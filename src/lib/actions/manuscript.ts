"use server";

import { durationInclusive, todayISO } from "@/lib/dates";
import { extractDocx, extractPlainText, type Extracted } from "@/lib/manuscript/extract";
import { analyzeProgress, type VersionPoint, type WritingActivity } from "@/lib/manuscript/progress";
import { requireUser } from "@/lib/supabase/server";
import { emptyToNull, toIntOrNull } from "@/lib/utils";
import { revalidatePath } from "next/cache";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX = 25 * 1024 * 1024;
const refresh = (projectId: string) => revalidatePath(`/projetos/${projectId}`, "layout");

export type UploadResult = { error?: string; ok?: boolean; words?: number; version?: number } | undefined;

export async function uploadManuscript(_: UploadResult, fd: FormData): Promise<UploadResult> {
  const projectId = String(fd.get("project_id"));
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Escolha um arquivo." };
  if (file.size > MAX) return { error: "O arquivo passa de 25 MB." };
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!["docx", "txt", "md"].includes(ext ?? "")) {
    return { error: "Formatos aceitos: .docx (Word ou exportado do Google Docs), .txt e .md. Arquivos .doc antigos precisam ser salvos como .docx." };
  }
  return ingestManuscript({
    projectId,
    buffer: Buffer.from(await file.arrayBuffer()),
    name: file.name,
    ext: ext as "docx" | "txt" | "md",
    notes: emptyToNull(fd.get("notes")),
    source: "upload",
  });
}

/**
 * Sincronização com o Google Docs: o navegador baixa o documento como .docx
 * pela API do Google Drive (com a permissão que o autor deu) e envia para cá.
 * Só cria versão nova quando o documento mudou desde a última sincronização.
 */
export async function syncGoogleDoc(fd: FormData): Promise<NonNullable<UploadResult> & { unchanged?: boolean }> {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const docId = String(fd.get("doc_id") ?? "");
  const docName = String(fd.get("doc_name") ?? "Documento do Google Docs").slice(0, 300);
  const modifiedTime = String(fd.get("modified_time") ?? "");
  const file = fd.get("file");
  if (!/^[\w-]{10,200}$/.test(docId)) return { error: "Documento inválido." };
  if (!(file instanceof File) || file.size === 0) return { error: "O Google Docs não devolveu o documento." };
  if (file.size > MAX) return { error: "O documento exportado passa de 25 MB." };

  const { data: current } = await supabase
    .from("manuscripts")
    .select("google_doc_id, google_doc_modified_at")
    .eq("project_id", projectId)
    .maybeSingle();
  const now = new Date().toISOString();
  const link = {
    project_id: projectId,
    source: "google_docs",
    google_doc_id: docId,
    google_doc_name: docName,
    google_doc_url: `https://docs.google.com/document/d/${docId}/edit`,
    last_synced_at: now,
    updated_at: now,
  };
  if (
    current?.google_doc_id === docId &&
    current.google_doc_modified_at &&
    modifiedTime &&
    new Date(current.google_doc_modified_at).getTime() >= new Date(modifiedTime).getTime()
  ) {
    await supabase.from("manuscripts").upsert(link);
    refresh(projectId);
    return { ok: true, unchanged: true };
  }

  const res = await ingestManuscript({
    projectId,
    buffer: Buffer.from(await file.arrayBuffer()),
    name: `${docName}.docx`,
    ext: "docx",
    notes: "Sincronizado do Google Docs",
    source: "google_docs",
  });
  if (res?.error) return res;
  await supabase.from("manuscripts").upsert({ ...link, google_doc_modified_at: modifiedTime || now });
  refresh(projectId);
  return res ?? { error: "Falha ao registrar a versão." };
}

export async function unlinkGoogleDoc(projectId: string) {
  const { supabase } = await requireUser();
  await supabase
    .from("manuscripts")
    .update({ source: "upload", google_doc_id: null, google_doc_name: null, google_doc_url: null, google_doc_modified_at: null })
    .eq("project_id", projectId);
  refresh(projectId);
  return { ok: true };
}

async function ingestManuscript(input: {
  projectId: string;
  buffer: Buffer;
  name: string;
  ext: "docx" | "txt" | "md";
  notes: string | null;
  source: "upload" | "google_docs";
}): Promise<UploadResult> {
  const { supabase } = await requireUser();
  const { projectId, buffer, name, ext } = input;

  let data: Extracted;
  try {
    data = ext === "docx" ? await extractDocx(buffer) : extractPlainText(buffer.toString("utf8"));
  } catch {
    return { error: "Não foi possível ler o arquivo. Verifique se ele abre normalmente no Word." };
  }
  if (data.words === 0) return { error: "Nenhum texto foi encontrado no arquivo." };


  const { data: goals } = await supabase.from("writing_goals").select("words_per_page").eq("project_id", projectId).maybeSingle();
  const wpp = goals?.words_per_page ?? 250;
  const { data: last } = await supabase
    .from("manuscript_versions")
    .select("version_number")
    .eq("project_id", projectId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const version = (last?.version_number ?? 0) + 1;
  const path = `${projectId}/v${String(version).padStart(3, "0")}-${crypto.randomUUID()}.${ext}`;
  const contentType = ext === "docx" ? DOCX : "text/plain";
  const up = await supabase.storage.from("manuscripts").upload(path, buffer, { contentType, upsert: false });
  if (up.error) return { error: `Falha ao guardar o arquivo: ${up.error.message}` };

  const { data: row, error } = await supabase
    .from("manuscript_versions")
    .insert({
      project_id: projectId,
      version_number: version,
      storage_path: path,
      file_name: name,
      file_type: ext,
      file_size: buffer.byteLength,
      word_count: data.words,
      char_count: data.chars,
      char_count_no_spaces: data.charsNoSpaces,
      page_count: data.pages ?? Math.max(1, Math.ceil(data.words / wpp)),
      page_count_is_estimate: !data.pagesFromDocument,
      chapter_count: data.chapters.length || null,
      chapters: data.chapters,
      notes: input.notes,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  if (input.source === "upload") {
    await supabase.from("manuscripts").upsert({ project_id: projectId, source: "upload", current_version_id: row.id, updated_at: new Date().toISOString() });
  } else {
    await supabase.from("manuscripts").upsert({ project_id: projectId, current_version_id: row.id, updated_at: new Date().toISOString() });
  }

  // Indicadores: o percentual das atividades ligadas à meta de palavras vem do manuscrito
  const { data: linked } = await supabase
    .from("activities")
    .select("id, word_target, status")
    .eq("project_id", projectId)
    .not("word_target", "is", null);
  for (const a of linked ?? []) {
    if (!a.word_target) continue;
    const pct = Math.min(100, Math.floor((data.words / a.word_target) * 100));
    const patch: Record<string, unknown> = { percent_complete: pct };
    if (a.status === "nao_iniciada" && pct > 0) patch.status = "em_andamento";
    await supabase.from("activities").update(patch).eq("id", a.id);
  }

  await supabase.from("project_events").insert({
    project_id: projectId,
    kind: "manuscrito_versao",
    summary: `Versão ${version} do manuscrito: ${data.words.toLocaleString("pt-BR")} palavras`,
  });
  refresh(projectId);
  return { ok: true, words: data.words, version };
}

export async function saveGoals(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  await supabase.from("writing_goals").upsert({
    project_id: projectId,
    total_words: toIntOrNull(fd.get("total_words")),
    daily_words: toIntOrNull(fd.get("daily_words")),
    weekly_words: toIntOrNull(fd.get("weekly_words")),
    monthly_words: toIntOrNull(fd.get("monthly_words")),
    words_per_chapter: toIntOrNull(fd.get("words_per_chapter")),
    start_date: emptyToNull(fd.get("start_date")),
    deadline: emptyToNull(fd.get("deadline")),
    words_per_page: toIntOrNull(fd.get("words_per_page")) ?? 250,
    updated_at: new Date().toISOString(),
  });
  refresh(projectId);
}

/** Aplica uma recomendação recalculada no servidor (nunca confia no payload do cliente). */
export async function applyRecommendation(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const recId = String(fd.get("recommendation"));

  const [{ data: versions }, { data: goals }, { data: activity }] = await Promise.all([
    supabase.from("manuscript_versions").select("created_at, word_count").eq("project_id", projectId).order("version_number"),
    supabase.from("writing_goals").select("*").eq("project_id", projectId).maybeSingle(),
    supabase
      .from("activities")
      .select("id, name, start_date, end_date, word_target")
      .eq("project_id", projectId)
      .not("word_target", "is", null)
      .neq("status", "cancelada")
      .order("start_date")
      .limit(1)
      .maybeSingle(),
  ]);
  const byDay = new Map<string, number>();
  for (const v of versions ?? []) byDay.set(new Date(v.created_at).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }), v.word_count);
  const points: VersionPoint[] = Array.from(byDay, ([date, words]) => ({ date, words }));
  const analysis = analyzeProgress(points, goals, (activity as WritingActivity) ?? null, todayISO());
  const rec = analysis.recommendations.find((r) => r.id === recId);
  if (!rec?.action) return;
  const a = rec.action;

  if (a.type === "set_weekly_goal") {
    await supabase.from("writing_goals").upsert({ project_id: projectId, ...(goals ?? {}), weekly_words: a.value, daily_words: a.daily, monthly_words: a.monthly, updated_at: new Date().toISOString() });
  } else if (a.type === "extend_deadline") {
    await supabase.from("writing_goals").upsert({ project_id: projectId, ...(goals ?? {}), deadline: a.date, updated_at: new Date().toISOString() });
  } else if (a.type === "sync_activity_end") {
    const { data: act } = await supabase.from("activities").select("start_date").eq("id", a.activityId).single();
    await supabase
      .from("activities")
      .update({ end_date: a.date, duration_days: act?.start_date ? durationInclusive(act.start_date, a.date) : null })
      .eq("id", a.activityId);
  } else if (a.type === "create_writing_activity") {
    const { data: phase } = await supabase.from("phases").select("id").eq("project_id", projectId).ilike("name", "%manuscrito%").limit(1).maybeSingle();
    await supabase.from("activities").insert({
      project_id: projectId,
      phase_id: phase?.id ?? null,
      name: "Escrever a primeira versão do manuscrito",
      description: "Meta de palavras acompanhada pelo módulo Manuscrito.",
      start_date: a.start,
      end_date: a.end,
      duration_days: durationInclusive(a.start, a.end),
      word_target: a.words,
      priority: "urgente",
      percent_complete: Math.min(100, Math.floor((analysis.current / a.words) * 100)),
      status: analysis.current > 0 ? "em_andamento" : "nao_iniciada",
    });
  }
  await supabase.from("project_events").insert({ project_id: projectId, kind: "recomendacao_aceita", summary: rec.title });
  refresh(projectId);
}

// Organização narrativa ---------------------------------------------------------

export async function saveNarrativeItem(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const id = emptyToNull(fd.get("id"));
  const values = {
    project_id: projectId,
    kind: String(fd.get("kind")),
    title: emptyToNull(fd.get("title")) ?? "Sem título",
    content: emptyToNull(fd.get("content")),
    status: String(fd.get("status") ?? "aberto"),
    parent_id: emptyToNull(fd.get("parent_id")),
  };
  if (id) await supabase.from("narrative_items").update(values).eq("id", id);
  else {
    const { count } = await supabase.from("narrative_items").select("id", { count: "exact", head: true }).eq("project_id", projectId).eq("kind", values.kind);
    await supabase.from("narrative_items").insert({ ...values, position: count ?? 0 });
  }
  refresh(projectId);
}

export async function deleteNarrativeItem(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("narrative_items").delete().eq("id", String(fd.get("id")));
  refresh(String(fd.get("project_id")));
}

export async function importChaptersFromManuscript(fd: FormData) {
  const { supabase } = await requireUser();
  const projectId = String(fd.get("project_id"));
  const { data: v } = await supabase
    .from("manuscript_versions")
    .select("chapters")
    .eq("project_id", projectId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: existing } = await supabase.from("narrative_items").select("title").eq("project_id", projectId).eq("kind", "capitulo");
  const have = new Set((existing ?? []).map((e) => e.title.toLowerCase()));
  const chapters = ((v?.chapters ?? []) as { title: string }[]).filter((c) => !have.has(c.title.toLowerCase()));
  if (chapters.length) {
    await supabase.from("narrative_items").insert(
      chapters.map((c, i) => ({ project_id: projectId, kind: "capitulo", title: c.title, position: (existing?.length ?? 0) + i, status: "em_andamento" })),
    );
  }
  refresh(projectId);
}
