import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Tabs } from "@/components/shell/tabs";
import { getProject } from "@/lib/data/projects";

export default async function DesignLayout({ children, params }: LayoutProps<"/projetos/[id]/design">) {
  const { id } = await params;
  const project = await getProject(id);
  const base = `/projetos/${id}/design`;
  return (
    <PageContainer>
      <div className="no-print">
        <PageHeader
          eyebrow="Módulo 01 · Design de Produto"
          title={project.title}
          description="A identidade do livro como obra e como produto. É a partir dela que o planejador e o assistente trabalham."
        />
      </div>
      <div className="mt-6">
        <Tabs
          items={[
            { href: base, label: "Identidade do Projeto", exact: true },
            { href: `${base}/briefing`, label: "Briefing" },
            { href: `${base}/referencias`, label: "Referências" },
            { href: `${base}/moodboard`, label: "Moodboard" },
          ]}
        />
      </div>
      <div className="mt-6">{children}</div>
    </PageContainer>
  );
}
