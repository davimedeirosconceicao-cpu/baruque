import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Tabs } from "@/components/shell/tabs";
import { ButtonLink } from "@/components/ui/button";
import { getProject } from "@/lib/data/projects";
import { Plus } from "lucide-react";

export default async function PlannerLayout({ children, params }: LayoutProps<"/projetos/[id]/planejador">) {
  const { id } = await params;
  const project = await getProject(id);
  const base = `/projetos/${id}/planejador`;
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Módulo 02 · Planejador de Projetos"
        title={project.title}
        description="O que precisa ser feito, quando, com quem e com quanto. Tudo editável, no seu ritmo."
        actions={
          <ButtonLink href={`${base}/atividades/nova`} variant="gold">
            <Plus size={16} /> Nova atividade
          </ButtonLink>
        }
      />
      <div className="mt-6">
        <Tabs
          items={[
            { href: base, label: "Cronograma", exact: true },
            { href: `${base}/atividades`, label: "Atividades" },
            { href: `${base}/recursos`, label: "Recursos e orçamento" },
            { href: `${base}/modelos`, label: "Modelos" },
          ]}
        />
      </div>
      <div className="mt-6">{children}</div>
    </PageContainer>
  );
}
