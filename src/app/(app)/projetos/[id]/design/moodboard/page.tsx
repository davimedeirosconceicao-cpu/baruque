import { Moodboard } from "@/components/design/moodboard";
import { getProject } from "@/lib/data/projects";
import { requireUser } from "@/lib/supabase/server";
import type { MoodboardItem } from "@/lib/types";

export const metadata = { title: "Moodboard" };

export default async function MoodboardPage({ params }: PageProps<"/projetos/[id]/design/moodboard">) {
  const { id } = await params;
  const project = await getProject(id);
  const { supabase } = await requireUser();
  const { data } = await supabase.from("moodboard_items").select("*").eq("project_id", id).order("position");
  const items = (data ?? []) as MoodboardItem[];
  const paths = items.map((i) => i.storage_path).filter(Boolean) as string[];
  const signed: Record<string, string> = {};
  if (paths.length) {
    const { data: urls } = await supabase.storage.from("moodboard").createSignedUrls(paths, 60 * 60);
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed[u.path] = u.signedUrl;
  }
  return <Moodboard project={project} items={items} signedUrls={signed} />;
}
