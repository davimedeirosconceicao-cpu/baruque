import { ActivityForm } from "@/components/planner/activity-form";
import { Button } from "@/components/ui/button";
import { deleteActivity, duplicateActivity } from "@/lib/actions/planner";
import { getPlannerData } from "@/lib/data/planner";
import { Copy, Trash2 } from "lucide-react";
import { notFound } from "next/navigation";

export const metadata = { title: "Atividade" };

export default async function EditActivityPage({ params, searchParams }: PageProps<"/projetos/[id]/planejador/atividades/[aid]">) {
  const { id, aid } = await params;
  const sp = await searchParams;
  const data = await getPlannerData(id);
  const activity = data.activities.find((a) => a.id === aid);
  if (!activity) notFound();
  const back = sp.voltar === "cronograma" ? `/projetos/${id}/planejador` : `/projetos/${id}/planejador/atividades`;
  return (
    <div className="flex flex-col gap-4">
      <ActivityForm projectId={id} activity={activity} {...data} back={back} />
      <div className="flex gap-2">
        <form action={duplicateActivity}>
          <input type="hidden" name="id" value={aid} />
          <input type="hidden" name="project_id" value={id} />
          <Button variant="secondary" size="sm">
            <Copy size={14} /> Duplicar
          </Button>
        </form>
        <form action={deleteActivity}>
          <input type="hidden" name="id" value={aid} />
          <input type="hidden" name="project_id" value={id} />
          <input type="hidden" name="back" value={back} />
          <Button variant="danger" size="sm">
            <Trash2 size={14} /> Excluir atividade
          </Button>
        </form>
      </div>
    </div>
  );
}
