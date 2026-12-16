"use server";

import { parseAudiences, summarizeAudiences } from "@/lib/audiences";
import { BRIEFING_STEPS } from "@/lib/domain";
import { CDD_CLASSES, LIST_SEPARATOR } from "@/lib/taxonomy";
import { requireUser } from "@/lib/supabase/server";
import type { MeasureUnit } from "@/lib/domain";
import { emptyToNull, toIntOrNull, toNumberOrNull } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";


function fieldsForStep(step: number, fd: FormData): Record<string, unknown> {
  switch (step) {
    case 0:
      return {
        title: emptyToNull(fd.get("title")) ?? "Livro sem título",
        subtitle: emptyToNull(fd.get("subtitle")),
        author_name: emptyToNull(fd.get("author_name")),
        series: emptyToNull(fd.get("series")),
      };
    case 1: {
      const cls = emptyToNull(fd.get("bibliographic_class"));
      const custom = emptyToNull(fd.get("bibliographic_class_custom"));
      const many = (k: string) =>
        [...new Set(fd.getAll(k).map((v) => String(v).trim()).filter(Boolean))].join(LIST_SEPARATOR) || null;
      const audiences = parseAudiences(fd.get("audiences"));
      return {
        genre: many("genre"),
        subgenre: many("subgenre"),
        bibliographic_class:
          cls === "__outra" ? custom : (CDD_CLASSES.find((c) => c.code === cls)?.label ?? cls),
        audiences,
        ...summarizeAudiences(audiences),
        language: emptyToNull(fd.get("language")),
        intended_format: many("intended_format"),
      };
    }
    case 2:
      return {
        measure_unit: (emptyToNull(fd.get("measure_unit")) ?? "words") as MeasureUnit,
        trim_size: emptyToNull(fd.get("trim_size")),
        est_pages: toIntOrNull(fd.get("est_pages")),
        est_words: toIntOrNull(fd.get("est_words")),
        est_chars: toIntOrNull(fd.get("est_chars")),
        goal_min: toIntOrNull(fd.get("goal_min")),
        goal_max: toIntOrNull(fd.get("goal_max")),
      };
    case 3:
      return {
        premise: emptyToNull(fd.get("premise")),
        synopsis: emptyToNull(fd.get("synopsis")),
        central_theme: emptyToNull(fd.get("central_theme")),
        core_message: emptyToNull(fd.get("core_message")),
        reader_experience: emptyToNull(fd.get("reader_experience")),
        voice_tone: emptyToNull(fd.get("voice_tone")),
        emotions: emptyToNull(fd.get("emotions")),
        atmosphere: emptyToNull(fd.get("atmosphere")),
      };
    case 4:
      return {
        current_stage: emptyToNull(fd.get("current_stage")) ?? "concepcao",
        target_date: emptyToNull(fd.get("target_date")),
        weekly_hours: toNumberOrNull(fd.get("weekly_hours")),
        budget_total: toNumberOrNull(fd.get("budget_total")),
        available_resources: emptyToNull(fd.get("available_resources")),
      };
    default:
      return {};
  }
}

export type BriefingResult = { error?: string } | undefined;

export async function saveBriefingStep(_: BriefingResult, fd: FormData): Promise<BriefingResult> {
  const { supabase } = await requireUser();
  const projectId = emptyToNull(fd.get("project_id"));
  const step = Number(fd.get("step") ?? 0);
  const intent = String(fd.get("intent") ?? "next");
  const values = fieldsForStep(step, fd);

  if (step === 2) {
    const v = values as { goal_min: number | null; goal_max: number | null };
    if (v.goal_min != null && v.goal_max != null && v.goal_min > v.goal_max) {
      return { error: "A meta mínima não pode ser maior que a máxima." };
    }
  }

  const last = BRIEFING_STEPS.length - 1;
  const nextStep = intent === "back" ? Math.max(0, step - 1) : intent === "save" ? step : Math.min(last, step + 1);

  let id = projectId;
  if (!id) {
    const { data, error } = await supabase
      .from("projects")
      .insert({ ...values, briefing_step: 1 })
      .select("id")
      .single();
    if (error) return { error: "Não foi possível criar o projeto. " + error.message };
    id = data.id as string;
    await supabase.from("project_events").insert({ project_id: id, kind: "projeto_criado", summary: "Projeto criado" });
  } else {
    const { data: current } = await supabase.from("projects").select("briefing_step").eq("id", id).single();
    const { error } = await supabase
      .from("projects")
      .update({ ...values, briefing_step: Math.max(current?.briefing_step ?? 0, Math.min(step + 1, BRIEFING_STEPS.length)) })
      .eq("id", id);
    if (error) return { error: "Não foi possível salvar. " + error.message };
  }

  revalidatePath(`/projetos/${id}`, "layout");
  revalidatePath("/projetos");

  if (intent === "finish") redirect(`/projetos/${id}/design?concluido=1`);
  redirect(`/projetos/${id}/design/briefing?etapa=${nextStep + 1}${intent === "save" ? "&salvo=1" : ""}`);
}

export async function archiveProject(fd: FormData) {
  const { supabase } = await requireUser();
  const id = String(fd.get("project_id"));
  const restore = fd.get("restore") === "1";
  await supabase.from("projects").update({ archived_at: restore ? null : new Date().toISOString() }).eq("id", id);
  revalidatePath("/projetos", "layout");
}

export async function deleteProject(fd: FormData) {
  const { supabase } = await requireUser();
  const id = String(fd.get("project_id"));
  const confirmTitle = String(fd.get("confirm") ?? "");
  const { data } = await supabase.from("projects").select("title").eq("id", id).single();
  if (!data || data.title.trim() !== confirmTitle.trim()) {
    redirect(`/configuracoes?erro=confirmacao`);
  }
  for (const bucket of ["moodboard", "manuscripts"]) {
    const { data: files } = await supabase.storage.from(bucket).list(id, { limit: 1000 });
    if (files?.length) await supabase.storage.from(bucket).remove(files.map((f) => `${id}/${f.name}`));
  }
  await supabase.from("projects").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/projetos");
}

export async function updateVisualIdentity(projectId: string, patch: Record<string, unknown>) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("projects").select("visual_identity").eq("id", projectId).single();
  const merged = { ...(data?.visual_identity ?? {}), ...patch };
  const { error } = await supabase.from("projects").update({ visual_identity: merged }).eq("id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projetos/${projectId}`, "layout");
}

export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from("profiles")
    .update({ full_name: emptyToNull(fd.get("full_name")), pen_name: emptyToNull(fd.get("pen_name")) })
    .eq("id", user.id);
  revalidatePath("/", "layout");
  redirect("/configuracoes?salvo=1");
}
