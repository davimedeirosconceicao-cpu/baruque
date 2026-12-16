import { ActivityForm } from "@/components/planner/activity-form";
import { getPlannerData } from "@/lib/data/planner";

export const metadata = { title: "Nova atividade" };

export default async function NewActivityPage({ params, searchParams }: PageProps<"/projetos/[id]/planejador/atividades/nova">) {
  const { id } = await params;
  const sp = await searchParams;
  const data = await getPlannerData(id);
  return (
    <ActivityForm
      projectId={id}
      activity={null}
      {...data}
      defaultPhase={typeof sp.etapa === "string" ? sp.etapa : null}
      back={`/projetos/${id}/planejador/atividades`}
    />
  );
}
