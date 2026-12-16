import { BriefingWizard } from "@/components/design/briefing-wizard";
import { PageContainer, PageHeader } from "@/components/shell/page-header";

export const metadata = { title: "Novo livro" };

export default function NewProjectPage() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Design de Produto · Cadastro inicial"
        title="Vamos dar forma ao seu livro"
        description="Responda no seu ritmo. Você pode pular campos e voltar depois: tudo é salvo a cada etapa."
      />
      <div className="mt-8">
        <BriefingWizard project={null} step={0} />
      </div>
    </PageContainer>
  );
}
