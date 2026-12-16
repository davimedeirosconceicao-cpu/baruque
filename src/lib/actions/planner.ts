"use server";

import { addDays, durationInclusive, todayISO } from "@/lib/dates";
import { DEFAULT_PHASES } from "@/lib/domain";
import { buildTemplate, recalculateDates, suggestPlan, wouldCreateCycle, type PlanDraft, type TemplateData } from "@/lib/planner";
import { requireUser } from "@/lib/supabase/server";
import type { Activity, ActivityDependency } from "@/lib/types";
import { emptyToNull, toIntOrNull, toNumberOrNull } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const refresh = (projectId: string) => revalidatePath(`/projetos/${projectId}`, "layout");

async function logEvent(projectId: string, kind: string, summary: string) {
  const { supabase } = await requireUser();
  await supabase.from("project_events").insert({ project_id: projectId, kind, summary });
}

async function latestWordCount(projectId: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("manuscript_versions")
    .select("word_count")
    .eq("project_id", projectId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.word_count ?? 0;
}

// ---------------------------------------------------------------------------
// Planejamento sugerido (regras) — sempre passa pela aprovação do autor
// ---------------------------------------------------------------------------

export async function generatePlanSuggestion(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const startDate = emptyToNull(fd.get("start_date")) ?? todayISO();
  // contexto do planejamento, perguntado antes de gerar a sugestão
  if (fd.has("current_stage")) {
    const { error: e0 } = await supabase
      .from("projects")
      .update({
        current_stage: emptyToNull(fd.get("current_stage")) ?? "concepcao",
        target_date: emptyToNull(fd.get("target_date")),
        weekly_hours: toNumberOrNull(fd.get("weekly_hours")),
        budget_total: toNumberOrNull(fd.get("budget_total")),
        available_resources: emptyToNull(fd.get("available_resources")),
      })
      .eq("id", projectId);
    if (e0) throw new Error(e0.message);
  }
  const { data: p, error } = await supabase.from("projects").select("*").eq("id", projectId).single();
  if (error || !p) throw new Error("Projeto não encontrado");
  const draft = suggestPlan(p, { startDate, currentWords: await latestWordCount(projectId) });

  await supabase.from("suggestions").update({ status: "recusada", decided_at: new Date().toISOString() })
    .eq("project_id", projectId).eq("kind", "plano_inicial").eq("status", "pendente");
  const { data: s, error: e2 } = await supabase
    .from("suggestions")
    .insert({
      project_id: projectId,
      origin: "regras",
      kind: "plano_inicial",
      title: "Planejamento inicial sugerido",
      rationale: draft.assumptions.join(" "),
      payload: draft,
    })
    .select("id")
    .single();
  if (e2) throw new Error(e2.message);
  redirect(`/projetos/${projectId}/planejador/sugestao?s=${s.id}`);
}

export async function applyPlanDraft(projectId: string, suggestionId: string, draft: PlanDraft) {
  const { supabase } = await requireUser();
  const chosen = draft.activities.filter((a) => a.include && a.name.trim());
  if (!chosen.length) return { error: "Selecione ao menos uma atividade." };
  for (const a of chosen) if (a.end_date < a.start_date) return { error: `"${a.name}": a conclusão é anterior ao início.` };

  const { data: existing } = await supabase.from("phases").select("id, name, position").eq("project_id", projectId);
  const phaseIds = new Map((existing ?? []).map((p) => [p.name, p.id as string]));
  let pos = Math.max(-1, ...(existing ?? []).map((p) => p.position)) + 1;
  for (const name of Array.from(new Set(chosen.map((a) => a.phase)))) {
    if (phaseIds.has(name)) continue;
    const { data, error } = await supabase.from("phases").insert({ project_id: projectId, name, position: pos++ }).select("id").single();
    if (error) return { error: error.message };
    phaseIds.set(name, data.id);
  }

  const { count } = await supabase.from("activities").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  const rows = chosen.map((a, i) => ({
    project_id: projectId,
    phase_id: phaseIds.get(a.phase) ?? null,
    name: a.name.trim(),
    description: a.description,
    start_date: a.start_date,
    end_date: a.end_date,
    duration_days: durationInclusive(a.start_date, a.end_date),
    priority: a.priority,
    word_target: a.word_target ?? null,
    cost_planned: a.cost_planned ?? 0,
    resources_needed: a.resources_needed ?? null,
    position: (count ?? 0) + i,
  }));
  const { data: inserted, error } = await supabase.from("activities").insert(rows).select("id");
  if (error) return { error: error.message };
  const idByKey = new Map(chosen.map((a, i) => [a.key, inserted[i].id as string]));
  const deps = chosen.flatMap((a) =>
    a.depends_on
      .filter((d) => idByKey.has(d.key))
      .map((d) => ({ project_id: projectId, activity_id: idByKey.get(a.key)!, predecessor_id: idByKey.get(d.key)!, kind: d.kind })),
  );
  if (deps.length) {
    const { error: e } = await supabase.from("activity_dependencies").insert(deps);
    if (e) return { error: e.message };
  }
  await supabase.from("suggestions").update({ status: "aceita", decided_at: new Date().toISOString() }).eq("id", suggestionId);
  await logEvent(projectId, "plano_aprovado", `Planejamento sugerido aprovado com ${chosen.length} atividades`);
  refresh(projectId);
  return { ok: true };
}

export async function rejectSuggestion(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  await supabase.from("suggestions").update({ status: "recusada", decided_at: new Date().toISOString() }).eq("id", String(fd.get("id")));
  refresh(projectId);
  const back = emptyToNull(fd.get("back"));
  if (back) redirect(back);
}

export async function startBlankPlan(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const { count } = await supabase.from("phases").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  if (!count) {
    await supabase.from("phases").insert(DEFAULT_PHASES.map((name, i) => ({ project_id: projectId, name, position: i })));
  }
  refresh(projectId);
  redirect(`/projetos/${projectId}/planejador/atividades`);
}

// ---------------------------------------------------------------------------
// Etapas
// ---------------------------------------------------------------------------

export async function createPhase(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const name = emptyToNull(fd.get("name"));
  if (!name) return;
  const { data } = await supabase.from("phases").select("position").eq("project_id", projectId).order("position", { ascending: false }).limit(1).maybeSingle();
  await supabase.from("phases").insert({ project_id: projectId, name, position: (data?.position ?? -1) + 1 });
  refresh(projectId);
}

export async function renamePhase(fd: FormData) {
  const { supabase } = await requireUser();
  const name = emptyToNull(fd.get("name"));
  if (!name) return;
  await supabase.from("phases").update({ name }).eq("id", String(fd.get("id")));
  refresh(String(fd.get("project_id")));
}

export async function deletePhase(fd: FormData) {
  const { supabase } = await requireUser();
  const id = String(fd.get("id"));
  const projectId = String(fd.get("project_id"));
  if (fd.get("with_activities") === "1") await supabase.from("activities").delete().eq("phase_id", id);
  await supabase.from("phases").delete().eq("id", id);
  refresh(projectId);
}

export async function movePhase(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = String(fd.get("id"));
  const dir = Number(fd.get("dir"));
  const { data } = await supabase.from("phases").select("id, position").eq("project_id", projectId).order("position");
  const list = data ?? [];
  const i = list.findIndex((p) => p.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((p, k) => supabase.from("phases").update({ position: k }).eq("id", p.id)));
  refresh(projectId);
}

// ---------------------------------------------------------------------------
// Atividades
// ---------------------------------------------------------------------------

export type SaveActivityResult = { error?: string } | undefined;

export async function saveActivity(_: SaveActivityResult, fd: FormData): Promise<SaveActivityResult> {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = emptyToNull(fd.get("id"));
  const name = emptyToNull(fd.get("name"));
  if (!name) return { error: "Dê um nome à atividade." };

  let start = emptyToNull(fd.get("start_date"));
  let end = emptyToNull(fd.get("end_date"));
  const duration = toIntOrNull(fd.get("duration_days"));
  // Duas das três informações (início, conclusão, duração) definem a terceira
  if (start && !end && duration) end = addDays(start, duration - 1);
  if (!start && end && duration) start = addDays(end, -(duration - 1));
  if (start && end && end < start) return { error: "A data de conclusão precisa ser igual ou posterior ao início." };

  const status = String(fd.get("status") ?? "nao_iniciada");
  let percent = Math.max(0, Math.min(100, toIntOrNull(fd.get("percent_complete")) ?? 0));
  if (status === "concluida") percent = 100;

  const values = {
    project_id: projectId,
    name,
    description: emptyToNull(fd.get("description")),
    phase_id: emptyToNull(fd.get("phase_id")),
    start_date: start,
    end_date: end,
    duration_days: start && end ? durationInclusive(start, end) : duration,
    assignee_id: emptyToNull(fd.get("assignee_id")),
    resources_needed: emptyToNull(fd.get("resources_needed")),
    cost_planned: toNumberOrNull(fd.get("cost_planned")) ?? 0,
    cost_actual: toNumberOrNull(fd.get("cost_actual")) ?? 0,
    priority: String(fd.get("priority") ?? "media"),
    status,
    percent_complete: percent,
    notes: emptyToNull(fd.get("notes")),
    word_target: toIntOrNull(fd.get("word_target")),
  };

  let activityId = id;
  if (id) {
    const { error } = await supabase.from("activities").update(values).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { count } = await supabase.from("activities").select("id", { count: "exact", head: true }).eq("project_id", projectId);
    const { data, error } = await supabase.from("activities").insert({ ...values, position: count ?? 0 }).select("id").single();
    if (error) return { error: error.message };
    activityId = data.id;
  }

  // Dependências: "independente" remove todas; caso contrário grava as predecessoras escolhidas
  const depKind = String(fd.get("dependency_kind") ?? "independente");
  const preds = fd.getAll("predecessors").map(String).filter(Boolean);
  const { data: allDeps } = await supabase.from("activity_dependencies").select("activity_id, predecessor_id").eq("project_id", projectId);
  const others = (allDeps ?? []).filter((d) => d.activity_id !== activityId);
  for (const p of preds) {
    if (wouldCreateCycle(activityId!, p, others)) {
      return { error: "Essa dependência criaria um ciclo (uma atividade esperando por ela mesma). Escolha outra predecessora." };
    }
  }
  await supabase.from("activity_dependencies").delete().eq("activity_id", activityId!);
  if (depKind !== "independente" && preds.length) {
    const { error } = await supabase
      .from("activity_dependencies")
      .insert(preds.map((p) => ({ project_id: projectId, activity_id: activityId, predecessor_id: p, kind: depKind })));
    if (error) return { error: error.message };
  }

  refresh(projectId);
  const back = String(fd.get("back") || `/projetos/${projectId}/planejador/atividades`);
  redirect(back.startsWith(`/projetos/${projectId}/`) ? back : `/projetos/${projectId}/planejador/atividades`);
}

export async function quickUpdateActivity(activityId: string, projectId: string, patch: Partial<Pick<Activity, "status" | "percent_complete" | "assignee_id" | "start_date" | "end_date">>) {
  const { supabase } = await requireUser();
  const p = { ...patch } as Record<string, unknown>;
  if (patch.status === "concluida") p.percent_complete = 100;
  if (patch.start_date && patch.end_date) p.duration_days = durationInclusive(patch.start_date, patch.end_date);
  const { error } = await supabase.from("activities").update(p).eq("id", activityId);
  if (error) return { error: error.message };
  refresh(projectId);
  return { ok: true };
}

export async function deleteActivity(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  await supabase.from("activities").delete().eq("id", String(fd.get("id")));
  refresh(projectId);
  const back = emptyToNull(fd.get("back"));
  if (back) redirect(back);
}

export async function duplicateActivity(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const { data: a } = await supabase.from("activities").select("*").eq("id", String(fd.get("id"))).single();
  if (!a) return;
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = a;
  void _id;
  void _c;
  void _u;
  await supabase.from("activities").insert({ ...rest, name: `${a.name} (cópia)`, status: "nao_iniciada", percent_complete: 0, cost_actual: 0, position: a.position + 1 });
  refresh(projectId);
}

export async function moveActivity(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = String(fd.get("id"));
  const dir = Number(fd.get("dir"));
  const { data } = await supabase.from("activities").select("id, phase_id, position").eq("project_id", projectId).order("position");
  const list = data ?? [];
  const me = list.find((a) => a.id === id);
  if (!me) return;
  const same = list.filter((a) => a.phase_id === me.phase_id);
  const i = same.findIndex((a) => a.id === id);
  const j = i + dir;
  if (j < 0 || j >= same.length) return;
  const other = same[j];
  await Promise.all([
    supabase.from("activities").update({ position: other.position }).eq("id", me.id),
    supabase.from("activities").update({ position: me.position === other.position ? other.position + dir : me.position }).eq("id", other.id),
  ]);
  refresh(projectId);
}

/** Aplica os ajustes de datas calculados a partir das dependências (após aprovação do autor). */
export async function applyRecalculation(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const [{ data: acts }, { data: deps }] = await Promise.all([
    supabase.from("activities").select("id, name, start_date, end_date, duration_days, status").eq("project_id", projectId),
    supabase.from("activity_dependencies").select("*").eq("project_id", projectId),
  ]);
  const { changes } = recalculateDates((acts ?? []) as Activity[], (deps ?? []) as ActivityDependency[]);
  const selected = new Set(fd.getAll("ids").map(String));
  const apply = changes.filter((c) => selected.has(c.id));
  await Promise.all(
    apply.map((c) =>
      supabase
        .from("activities")
        .update({ start_date: c.to.start, end_date: c.to.end, duration_days: durationInclusive(c.to.start, c.to.end) })
        .eq("id", c.id),
    ),
  );
  if (apply.length) await logEvent(projectId, "datas_recalculadas", `Datas de ${apply.length} atividade(s) ajustadas pelas dependências`);
  refresh(projectId);
  redirect(`/projetos/${projectId}/planejador`);
}

// ---------------------------------------------------------------------------
// Pessoas, recursos e orçamento
// ---------------------------------------------------------------------------

export async function savePerson(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = emptyToNull(fd.get("id"));
  const values = {
    project_id: projectId,
    name: emptyToNull(fd.get("name")) ?? "Sem nome",
    role: String(fd.get("role") ?? "outro"),
    contact: emptyToNull(fd.get("contact")),
    notes: emptyToNull(fd.get("notes")),
  };
  if (id) await supabase.from("people").update(values).eq("id", id);
  else await supabase.from("people").insert(values);
  refresh(projectId);
}

export async function saveResource(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = emptyToNull(fd.get("id"));
  const values = {
    project_id: projectId,
    name: emptyToNull(fd.get("name")) ?? "Sem nome",
    kind: String(fd.get("kind") ?? "ferramenta"),
    contact: emptyToNull(fd.get("contact")),
    estimated_cost: toNumberOrNull(fd.get("estimated_cost")),
    notes: emptyToNull(fd.get("notes")),
  };
  if (id) await supabase.from("resources").update(values).eq("id", id);
  else await supabase.from("resources").insert(values);
  refresh(projectId);
}

export async function saveBudgetItem(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = emptyToNull(fd.get("id"));
  const values = {
    project_id: projectId,
    description: emptyToNull(fd.get("description")) ?? "Sem descrição",
    category: String(fd.get("category") ?? "outros"),
    planned: toNumberOrNull(fd.get("planned")) ?? 0,
    actual: toNumberOrNull(fd.get("actual")) ?? 0,
    responsible_id: emptyToNull(fd.get("responsible_id")),
    activity_id: emptyToNull(fd.get("activity_id")),
    notes: emptyToNull(fd.get("notes")),
  };
  if (id) await supabase.from("budget_items").update(values).eq("id", id);
  else await supabase.from("budget_items").insert(values);
  refresh(projectId);
}

export async function deleteRow(fd: FormData) {
  const { supabase } = await requireUser();
  const table = String(fd.get("table"));
  if (!["people", "resources", "budget_items"].includes(table)) return;
  await supabase.from(table).delete().eq("id", String(fd.get("id")));
  refresh(String(fd.get("project_id")));
}

// ---------------------------------------------------------------------------
// Modelos de planejamento
// ---------------------------------------------------------------------------

export async function saveTemplate(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const name = emptyToNull(fd.get("name"));
  if (!name) return;
  const [{ data: phases }, { data: acts }, { data: deps }] = await Promise.all([
    supabase.from("phases").select("id, name").eq("project_id", projectId).order("position"),
    supabase.from("activities").select("*").eq("project_id", projectId).order("position"),
    supabase.from("activity_dependencies").select("*").eq("project_id", projectId),
  ]);
  const data = buildTemplate(phases ?? [], (acts ?? []) as Activity[], (deps ?? []) as ActivityDependency[]);
  await supabase.from("plan_templates").insert({ name, description: emptyToNull(fd.get("description")), data });
  refresh(projectId);
}

export async function applyTemplate(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const start = emptyToNull(fd.get("start_date")) ?? todayISO();
  const { data: t } = await supabase.from("plan_templates").select("*").eq("id", String(fd.get("template_id"))).single();
  if (!t) return;
  const data = t.data as TemplateData;
  const draft: PlanDraft = {
    phases: data.phases,
    activities: data.activities.map((a) => ({
      key: a.ref,
      name: a.name,
      description: a.description ?? "",
      phase: a.phase ?? data.phases[0] ?? "Etapas",
      start_date: addDays(start, a.offset_days),
      end_date: addDays(start, a.offset_days + Math.max(1, a.duration_days) - 1),
      priority: a.priority,
      depends_on: a.depends_on.map((d) => ({ key: d.ref, kind: d.kind })),
      word_target: a.word_target ?? undefined,
      cost_planned: a.cost_planned ?? undefined,
      resources_needed: a.resources_needed ?? undefined,
      include: true,
    })),
    assumptions: [`Modelo "${t.name}" aplicado a partir de ${start.split("-").reverse().join("/")}.`],
    warnings: [],
    projected_end: start,
  };
  draft.projected_end = draft.activities.reduce((m, a) => (a.end_date > m ? a.end_date : m), start);
  const { data: s } = await supabase
    .from("suggestions")
    .insert({ project_id: projectId, origin: "regras", kind: "plano_inicial", title: `Modelo: ${t.name}`, rationale: draft.assumptions[0], payload: draft })
    .select("id")
    .single();
  redirect(`/projetos/${projectId}/planejador/sugestao?s=${s!.id}`);
}

export async function deleteTemplate(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("plan_templates").delete().eq("id", String(fd.get("id")));
  refresh(String(fd.get("project_id")));
}
