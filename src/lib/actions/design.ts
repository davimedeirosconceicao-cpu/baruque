"use server";

import { parsePrice } from "@/lib/books/price";
import { requireUser } from "@/lib/supabase/server";
import { emptyToNull } from "@/lib/utils";
import { revalidatePath } from "next/cache";

function refreshDesign(projectId: string) {
  revalidatePath(`/projetos/${projectId}`, "layout");
}

export async function addReference(input: {
  project_id: string;
  kind: string;
  title: string;
  creator?: string | null;
  year?: string | null;
  url?: string | null;
  cover_url?: string | null;
  isbn?: string | null;
  publisher?: string | null;
  description?: string | null;
  source?: string;
  external_id?: string | null;
  notes?: string | null;
  price?: number | null;
}) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("literary_references").insert({ ...input, source: input.source ?? "manual" });
  if (error) return { error: error.message };
  refreshDesign(input.project_id);
  return { ok: true };
}

export async function addManualReference(fd: FormData) {
  const project_id = String(fd.get("project_id"));
  const title = emptyToNull(fd.get("title"));
  if (!title) return;
  await addReference({
    project_id,
    kind: String(fd.get("kind") ?? "book"),
    title,
    creator: emptyToNull(fd.get("creator")),
    url: emptyToNull(fd.get("url")),
    notes: emptyToNull(fd.get("notes")),
  });
}

export async function updateReferenceNotes(fd: FormData) {
  const { supabase } = await requireUser();
  const id = String(fd.get("id"));
  const project_id = String(fd.get("project_id"));
  const update: { notes: string | null; price?: number | null } = { notes: emptyToNull(fd.get("notes")) };
  if (fd.has("price")) update.price = parsePrice(String(fd.get("price") ?? ""));
  await supabase.from("literary_references").update(update).eq("id", id);
  refreshDesign(project_id);
}

export async function deleteReference(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("literary_references").delete().eq("id", String(fd.get("id")));
  refreshDesign(String(fd.get("project_id")));
}

// Moodboard -------------------------------------------------------------------

export async function addMoodboardItem(input: {
  project_id: string;
  kind: "image" | "link" | "note";
  storage_path?: string | null;
  url?: string | null;
  caption?: string | null;
  category?: string;
  colors?: string[];
}) {
  const { supabase } = await requireUser();
  const { data: last } = await supabase
    .from("moodboard_items")
    .select("position")
    .eq("project_id", input.project_id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase
    .from("moodboard_items")
    .insert({ ...input, position: (last?.position ?? -1) + 1, category: input.category ?? "referencias" });
  if (error) return { error: error.message };
  refreshDesign(input.project_id);
  return { ok: true };
}

export async function updateMoodboardItem(id: string, projectId: string, patch: { caption?: string | null; category?: string }) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("moodboard_items").update(patch).eq("id", id);
  if (error) return { error: error.message };
  refreshDesign(projectId);
  return { ok: true };
}

export async function deleteMoodboardItem(id: string, projectId: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("moodboard_items").select("storage_path").eq("id", id).single();
  if (data?.storage_path) await supabase.storage.from("moodboard").remove([data.storage_path]);
  await supabase.from("moodboard_items").delete().eq("id", id);
  refreshDesign(projectId);
  return { ok: true };
}

export async function reorderMoodboard(projectId: string, orderedIds: string[]) {
  const { supabase } = await requireUser();
  await Promise.all(orderedIds.map((id, i) => supabase.from("moodboard_items").update({ position: i }).eq("id", id)));
  refreshDesign(projectId);
  return { ok: true };
}
