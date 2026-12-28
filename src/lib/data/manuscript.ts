import "server-only";
import { numberChapters } from "@/lib/story";
import { requireUser } from "@/lib/supabase/server";
import type { ManuscriptVersion, NarrativeItem, WritingGoals } from "@/lib/types";
import { cache } from "react";
import type { VersionPoint, WritingActivity } from "../manuscript/progress";

export const getManuscriptData = cache(async (projectId: string) => {
  const { supabase } = await requireUser();
  const [versions, goals, writing, narrative, manuscript] = await Promise.all([
    supabase.from("manuscript_versions").select("*").eq("project_id", projectId).order("version_number"),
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
    supabase.from("narrative_items").select("*").eq("project_id", projectId).order("position").order("created_at"),
    supabase.from("manuscripts").select("*").eq("project_id", projectId).maybeSingle(),
  ]);
  const list = (versions.data ?? []) as ManuscriptVersion[];
  // Um ponto por dia: a última versão enviada naquele dia (data no fuso de São Paulo)
  const byDay = new Map<string, number>();
  for (const v of list) {
    const day = new Date(v.created_at).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    byDay.set(day, v.word_count);
  }
  const points: VersionPoint[] = Array.from(byDay, ([date, words]) => ({ date, words }));
  const narrativeItems = (narrative.data ?? []) as NarrativeItem[];
  const chapters = new Map(numberChapters(narrativeItems.filter((n) => n.kind === "capitulo")).map((c) => [c.id, c]));
  return {
    versions: list,
    latest: list.at(-1) ?? null,
    points,
    goals: (goals.data ?? null) as WritingGoals | null,
    writingActivity: (writing.data ?? null) as WritingActivity | null,
    narrative: narrativeItems.map((n) => chapters.get(n.id) ?? n),
    manuscript: manuscript.data as {
      source: string;
      google_doc_url: string | null;
      google_doc_id: string | null;
      google_doc_name: string | null;
      last_synced_at: string | null;
    } | null,
  };
});
