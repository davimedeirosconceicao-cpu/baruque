import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Tabs } from "@/components/shell/tabs";
import { StoryProvider } from "@/components/story/story-provider";
import { getProject } from "@/lib/data/projects";
import { getStoryData } from "@/lib/data/story";

const STEPS = [
  ["Junte", "Anote os eventos e as informações-chave, em qualquer ordem. Use “?” no que ainda não sabe."],
  ["Ordene", "Comece pelo fim e volte perguntando: o que precisa acontecer antes disso?"],
  ["Distribua", "Escolha em que capítulo o leitor encontra cada evento e o que será desenvolvido nele."],
  ["Revise", "Veja as perguntas em aberto, os capítulos vazios e as tramas que somem."],
];

export default async function StoryLayout({ children, params }: LayoutProps<"/projetos/[id]/historia">) {
  const { id } = await params;
  const [project, { characters, ...data }] = await Promise.all([getProject(id), getStoryData(id)]);
  const base = `/projetos/${id}/historia`;
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Módulo 03 · Eventos e Capítulos"
        title={project.title}
        description="O que acontece na história, em que ordem, e o que entra em cada capítulo."
      />
      <details className="mt-4 rounded-[var(--radius-card)] border border-salvia-200 bg-white" open={!data.events.length && !data.chapters.length}>
        <summary className="cursor-pointer px-5 py-3 text-sm font-semibold text-petroleo-900">Como planejar aqui, em quatro passos</summary>
        <ol className="grid gap-4 px-5 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="text-sm text-cinza-700">
              <p className="font-semibold text-petroleo-900">
                {i + 1}. {title}
              </p>
              {body}
            </li>
          ))}
        </ol>
      </details>
      <div className="mt-6">
        <Tabs
          items={[
            { href: base, label: "Eventos", exact: true },
            { href: `${base}/capitulos`, label: "Capítulos" },
            { href: `${base}/mapa`, label: "Mapa da trama" },
            { href: `${base}/revisao`, label: "Revisão" },
          ]}
        />
      </div>
      <div className="mt-6">
        <StoryProvider projectId={id} data={data} characters={characters}>
          {children}
        </StoryProvider>
      </div>
    </PageContainer>
  );
}
