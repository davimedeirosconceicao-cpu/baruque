import "server-only";
import { requireUser } from "@/lib/supabase/server";
import type { Project } from "@/lib/types";
import { notFound } from "next/navigation";
import { cache } from "react";

export const getProject = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data as Project;
});

export const listProjects = cache(async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("projects")
    .select("id, title, subtitle, genre, subgenre, current_stage, target_audience, updated_at, archived_at, visual_identity, est_words, measure_unit")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Pick<
    Project,
    | "id"
    | "title"
    | "subtitle"
    | "genre"
    | "subgenre"
    | "current_stage"
    | "target_audience"
    | "updated_at"
    | "archived_at"
    | "visual_identity"
    | "est_words"
    | "measure_unit"
  >[];
});
