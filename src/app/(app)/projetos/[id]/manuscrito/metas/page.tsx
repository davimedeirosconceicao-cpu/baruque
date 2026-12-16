import { GoalsForm } from "@/components/manuscript/goals-form";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { getManuscriptData } from "@/lib/data/manuscript";
import { getProject } from "@/lib/data/projects";
import { todayISO } from "@/lib/dates";

export const metadata = { title: "Metas de escrita" };

export default async function GoalsPage({ params }: PageProps<"/projetos/[id]/manuscrito/metas">) {
  const { id } = await params;
  const [project, data] = await Promise.all([getProject(id), getManuscriptData(id)]);
  // Sem metas salvas, partimos do briefing e da atividade de escrita do planejador
  const defaults = {
    total_words: String(project.est_words ?? data.writingActivity?.word_target ?? ""),
    start_date: data.writingActivity?.start_date ?? todayISO(),
    deadline: data.writingActivity?.end_date ?? project.target_date ?? "",
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <CardHeader title="Metas de escrita" description="Elas alimentam o progresso, o ritmo necessário e as recomendações." />
        <CardBody>
          <GoalsForm projectId={id} goals={data.goals} defaults={defaults} />
        </CardBody>
      </Card>
      <Card className="self-start">
        <CardHeader title="Como as metas são usadas" />
        <CardBody className="flex flex-col gap-3 text-sm text-cinza">
          <p>A meta total e o prazo desenham a linha do planejado no gráfico de evolução e definem onde você deveria estar hoje.</p>
          <p>As metas diária, semanal e mensal aparecem ao lado do que foi escrito em cada período, medido pelas versões enviadas.</p>
          <p>
            {data.writingActivity
              ? `A atividade "${data.writingActivity.name}" do planejador tem o percentual atualizado a cada nova versão do manuscrito.`
              : "Nenhuma atividade do planejador tem meta de palavras. Na aba Progresso, a Baruque sugere criar uma, ligada a estas metas."}
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
