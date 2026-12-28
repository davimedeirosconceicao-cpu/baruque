import { ChaptersView } from "@/components/story/chapters-view";
import { getManuscriptData } from "@/lib/data/manuscript";
import { getProject } from "@/lib/data/projects";
import { getStoryData } from "@/lib/data/story";
import { writtenWords } from "@/lib/story";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Capítulos" };

export default async function StoryChaptersPage({ params }: PageProps<"/projetos/[id]/historia/capitulos">) {
  const { id } = await params;
  const [project, { chapters }, { latest, goals }] = await Promise.all([getProject(id), getStoryData(id), getManuscriptData(id)]);
  const total = goals?.total_words ?? project.est_words;
  const each = goals?.words_per_chapter;
  const count = total && each ? Math.round(total / each) : 0;
  const suggested =
    total && each && count >= 1
      ? { count, reason: `Com ${formatNumber(total)} palavras no livro e ${formatNumber(each)} por capítulo, a estimativa é de ${count} capítulos.` }
      : null;
  return (
    <ChaptersView
      written={Object.fromEntries(writtenWords(chapters, latest?.chapters ?? []))}
      manuscriptChapters={latest?.chapters.length ?? 0}
      suggested={suggested}
    />
  );
}
