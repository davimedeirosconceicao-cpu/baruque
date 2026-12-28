import "server-only";
import { getProject } from "@/lib/data/projects";
import { numberChapters, type StoryData } from "@/lib/story";
import { requireUser } from "@/lib/supabase/server";
import type { NarrativeItem, StoryEvent, StoryEventLink, StoryThread } from "@/lib/types";
import { cache } from "react";

export const getStoryData = cache(async (projectId: string): Promise<StoryData & { characters: string[] }> => {
  const { supabase } = await requireUser();
  const [project, events, narrative, threads, links] = await Promise.all([
    getProject(projectId),
    supabase.from("story_events").select("*").eq("project_id", projectId).order("position").order("created_at"),
    supabase.from("narrative_items").select("*").eq("project_id", projectId).in("kind", ["capitulo", "personagem"]).order("position").order("created_at"),
    supabase.from("story_threads").select("*").eq("project_id", projectId).order("position").order("created_at"),
    supabase.from("story_event_links").select("event_id, requires_id").eq("project_id", projectId),
  ]);
  for (const r of [events, narrative, threads, links]) if (r.error) throw r.error;
  const items = (narrative.data ?? []) as NarrativeItem[];
  return {
    events: (events.data ?? []) as StoryEvent[],
    chapters: numberChapters(items.filter((n) => n.kind === "capitulo")),
    threads: (threads.data ?? []) as StoryThread[],
    links: (links.data ?? []) as StoryEventLink[],
    structure: project.story_structure,
    characters: items.filter((n) => n.kind === "personagem").map((n) => n.title),
  };
});
