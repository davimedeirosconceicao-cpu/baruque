"use server";

import { getStoryData } from "@/lib/data/story";
import { STORY_EVENT_KINDS, type StoryEventKind } from "@/lib/domain";
import { getStructure, parseEventLines, parseOutline, positionsForNew, requirementCycle, THREAD_COLORS, type ParsedEvent } from "@/lib/story";
import { requireUser } from "@/lib/supabase/server";
import type { NarrativeItem, StoryEvent } from "@/lib/types";
import { revalidatePath } from "next/cache";

export type StoryResult = { error?: string };

const MAX_BATCH = 300;
const refresh = (projectId: string) => revalidatePath(`/projetos/${projectId}`, "layout");
const text = (v: unknown, max = 5000) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s || null;
};

function done(projectId: string, error?: { message: string } | null): StoryResult {
  refresh(projectId);
  if (!error) return {};
  console.error("historia:", error.message);
  return { error: "Não foi possível salvar. Confira sua conexão e tente de novo." };
}

function newEvents(projectId: string, parsed: ParsedEvent[], positions: number[], extra: Partial<StoryEvent>, chapterStart = 0) {
  return parsed.map((e, i) => ({
    id: crypto.randomUUID(),
    project_id: projectId,
    title: e.title,
    kind: e.kind,
    is_open: e.is_open,
    position: positions[i],
    chapter_position: chapterStart + i + 1,
    ...extra,
  }));
}

// Eventos -------------------------------------------------------------------------

/** Captura rápida: cada linha do texto vira um evento. */
export async function addStoryEvents(projectId: string, input: { text: string; threadId: string | null; chapterId: string | null }): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const parsed = parseEventLines(String(input.text ?? ""));
  if (!parsed.length) return { error: "Escreva pelo menos um evento." };
  if (parsed.length > MAX_BATCH) return { error: `Adicione no máximo ${MAX_BATCH} eventos por vez.` };
  const { events, chapters } = await getStoryData(projectId);
  const start = Math.max(0, ...events.filter((e) => e.chapter_id === input.chapterId).map((e) => e.chapter_position));
  const rows = newEvents(
    projectId,
    parsed,
    positionsForNew(events, chapters, input.chapterId, parsed.length),
    { thread_id: input.threadId || null, chapter_id: input.chapterId || null },
    start,
  );
  const { error } = await supabase.from("story_events").insert(rows);
  return done(projectId, error);
}

export type EventInput = Pick<
  StoryEvent,
  "title" | "description" | "kind" | "is_open" | "open_question" | "thread_id" | "beat" | "story_time" | "chapter_id"
> & { requires: string[] };

export async function saveStoryEvent(projectId: string, id: string | null, input: EventInput): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { events, chapters, links } = await getStoryData(projectId);
  const current = id ? events.find((e) => e.id === id) : null;
  if (id && !current) return { error: "Este evento não existe mais. Atualize a página." };

  const known = new Set(events.map((e) => e.id));
  const requires = Array.from(new Set(input.requires ?? [])).filter((r) => known.has(r) && r !== id);
  if (id && requirementCycle(links, id, requires)) {
    return { error: "Esses eventos dependeriam um do outro em círculo. Revise o campo \"Precisa acontecer antes\"." };
  }

  const title = text(input.title, 300);
  const values: Record<string, unknown> = {
    title: title ?? "?",
    description: text(input.description),
    kind: input.kind in STORY_EVENT_KINDS ? (input.kind as StoryEventKind) : "evento",
    is_open: Boolean(input.is_open) || !title || title === "?",
    open_question: text(input.open_question, 1000),
    thread_id: input.thread_id || null,
    beat: text(input.beat, 40),
    story_time: text(input.story_time, 200),
    chapter_id: input.chapter_id || null,
  };
  if (!current || current.chapter_id !== values.chapter_id) {
    values.chapter_position = Math.max(0, ...events.filter((e) => e.chapter_id === values.chapter_id).map((e) => e.chapter_position)) + 1;
  }

  const eventId = id ?? crypto.randomUUID();
  if (id) {
    const { error } = await supabase.from("story_events").update(values).eq("id", id).eq("project_id", projectId);
    if (error) return done(projectId, error);
  } else {
    const [position] = positionsForNew(events, chapters, input.chapter_id || null, 1);
    const { error } = await supabase.from("story_events").insert({ ...values, id: eventId, project_id: projectId, position });
    if (error) return done(projectId, error);
  }

  const before = links.filter((l) => l.event_id === eventId).map((l) => l.requires_id);
  const removed = before.filter((r) => !requires.includes(r));
  const added = requires.filter((r) => !before.includes(r));
  if (removed.length) {
    const { error } = await supabase.from("story_event_links").delete().eq("project_id", projectId).eq("event_id", eventId).in("requires_id", removed);
    if (error) return done(projectId, error);
  }
  if (added.length) {
    const { error } = await supabase.from("story_event_links").insert(added.map((r) => ({ project_id: projectId, event_id: eventId, requires_id: r })));
    if (error) return done(projectId, error);
  }
  return done(projectId);
}

export async function deleteStoryEvent(projectId: string, id: string): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("story_events").delete().eq("id", id).eq("project_id", projectId);
  return done(projectId, error);
}

/** Nova ordem cronológica (lista completa de eventos). */
export async function reorderStoryEvents(projectId: string, ids: string[]): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reorder_story_events", { p_project: projectId, p_ids: ids });
  return done(projectId, error);
}

/** Coloca os eventos num capítulo (ou fora de todos), na ordem recebida. */
export async function placeStoryEvents(projectId: string, chapterId: string | null, ids: string[]): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("place_story_events", { p_project: projectId, p_chapter: chapterId, p_ids: ids });
  return done(projectId, error);
}

// Capítulos -----------------------------------------------------------------------

export type ChapterInput = Pick<NarrativeItem, "title" | "content" | "is_open" | "open_question" | "pov" | "change_note">;

export async function saveStoryChapter(projectId: string, id: string | null, input: ChapterInput): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { chapters } = await getStoryData(projectId);
  const number = (id ? chapters.findIndex((c) => c.id === id) : chapters.length) + 1;
  const values = {
    title: text(input.title, 300) ?? `Capítulo ${number}`,
    content: text(input.content),
    is_open: Boolean(input.is_open),
    open_question: text(input.open_question, 1000),
    pov: text(input.pov, 200),
    change_note: text(input.change_note, 1000),
  };
  const { error } = id
    ? await supabase.from("narrative_items").update(values).eq("id", id).eq("project_id", projectId).eq("kind", "capitulo")
    : await supabase.from("narrative_items").insert({ ...values, project_id: projectId, kind: "capitulo", position: nextPosition(chapters) });
  return done(projectId, error);
}

const nextPosition = (chapters: NarrativeItem[]) => Math.max(-1, ...chapters.map((c) => c.position)) + 1;

/** Cria capítulos em aberto para o autor ir preenchendo. */
export async function addBlankChapters(projectId: string, count: number): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const n = Math.floor(Number(count));
  if (!(n >= 1 && n <= 100)) return { error: "Escolha de 1 a 100 capítulos." };
  const { chapters } = await getStoryData(projectId);
  const base = nextPosition(chapters);
  const { error } = await supabase.from("narrative_items").insert(
    Array.from({ length: n }, (_, i) => ({
      project_id: projectId,
      kind: "capitulo",
      title: `Capítulo ${chapters.length + i + 1}`,
      is_open: true,
      position: base + i,
    })),
  );
  return done(projectId, error);
}

export async function reorderChapters(projectId: string, ids: string[]): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reorder_chapters", { p_project: projectId, p_ids: ids });
  return done(projectId, error);
}

/** Exclui só o capítulo: os eventos dele voltam para "sem capítulo". */
export async function deleteStoryChapter(projectId: string, id: string): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("narrative_items").delete().eq("id", id).eq("project_id", projectId).eq("kind", "capitulo");
  return done(projectId, error);
}

/** Importa um planejamento colado como texto, sempre acrescentando ao que já existe. */
export async function importOutline(projectId: string, source: string): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const outline = parseOutline(String(source ?? "").slice(0, 200_000));
  const total = outline.loose.length + outline.chapters.reduce((s, c) => s + c.events.length + 1, 0);
  if (!total) return { error: "Não encontrei capítulos nem eventos no texto." };
  if (total > 1000) return { error: "O texto tem mais de 1.000 itens. Importe em partes." };
  const { events, chapters } = await getStoryData(projectId);
  const base = nextPosition(chapters);
  const rows = outline.chapters.map((c, i) => ({
    id: crypto.randomUUID(),
    project_id: projectId,
    kind: "capitulo",
    title: c.title,
    is_open: c.is_open,
    position: base + i,
  }));
  if (rows.length) {
    const { error } = await supabase.from("narrative_items").insert(rows);
    if (error) return done(projectId, error);
  }
  let position = Math.max(0, ...events.map((e) => e.position));
  const next = (n: number) => Array.from({ length: n }, () => ++position);
  const eventRows = [
    ...newEvents(projectId, outline.loose, next(outline.loose.length), { chapter_id: null }),
    ...outline.chapters.flatMap((c, i) => newEvents(projectId, c.events, next(c.events.length), { chapter_id: rows[i].id })),
  ];
  if (eventRows.length) {
    const { error } = await supabase.from("story_events").insert(eventRows);
    if (error) {
      // Desfaz os capítulos para uma nova tentativa não duplicar a lista
      if (rows.length) await supabase.from("narrative_items").delete().eq("project_id", projectId).in("id", rows.map((r) => r.id));
      return done(projectId, error);
    }
  }
  await supabase.from("project_events").insert({
    project_id: projectId,
    kind: "historia_importada",
    summary: `Planejamento importado: ${rows.length} capítulos e ${eventRows.length} eventos`,
  });
  return done(projectId);
}

// Tramas e estrutura ----------------------------------------------------------------

export async function saveStoryThread(projectId: string, id: string | null, input: { name: string; color?: string }): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const name = text(input.name, 80);
  if (!name) return { error: "Dê um nome à trama." };
  if (id) {
    const color = /^#[0-9a-f]{6}$/i.test(input.color ?? "") ? { color: input.color } : {};
    const { error } = await supabase.from("story_threads").update({ name, ...color }).eq("id", id).eq("project_id", projectId);
    return done(projectId, error);
  }
  const { threads } = await getStoryData(projectId);
  const color = THREAD_COLORS.find((c) => !threads.some((t) => t.color === c)) ?? THREAD_COLORS[threads.length % THREAD_COLORS.length];
  const { error } = await supabase.from("story_threads").insert({
    project_id: projectId,
    name,
    color,
    position: Math.max(-1, ...threads.map((t) => t.position)) + 1,
  });
  return done(projectId, error);
}

export async function deleteStoryThread(projectId: string, id: string): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("story_threads").delete().eq("id", id).eq("project_id", projectId);
  return done(projectId, error);
}

export async function setStoryStructure(projectId: string, key: string | null): Promise<StoryResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("projects")
    .update({ story_structure: getStructure(key)?.key ?? null })
    .eq("id", projectId);
  return done(projectId, error);
}
