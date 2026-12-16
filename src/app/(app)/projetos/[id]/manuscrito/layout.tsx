import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Tabs } from "@/components/shell/tabs";
import { getProject } from "@/lib/data/projects";

export default async function ManuscriptLayout({ children, params }: LayoutProps<"/projetos/[id]/manuscrito">) {
  const { id } = await params;
  const project = await getProject(id);
  const base = `/projetos/${id}/manuscrito`;
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Módulo 03 · Manuscrito"
        title={project.title}
        description="O texto do livro, medido a cada versão e ligado às metas e ao planejamento."
      />
      <div className="mt-6">
        <Tabs
          items={[
            { href: base, label: "Progresso", exact: true },
            { href: `${base}/metas`, label: "Metas de escrita" },
            { href: `${base}/narrativa`, label: "Organização narrativa" },
            { href: `${base}/versoes`, label: "Versões" },
          ]}
        />
      </div>
      <div className="mt-6">{children}</div>
    </PageContainer>
  );
}
