import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { DataBadge } from "@/components/ui/badge";
import { applyRecalculation } from "@/lib/actions/planner";
import { getPlannerData } from "@/lib/data/planner";
import { recalculateDates } from "@/lib/planner";
import { formatDate } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Ajustar datas" };

export default async function RecalcPage({ params }: PageProps<"/projetos/[id]/planejador/recalcular">) {
  const { id } = await params;
  const data = await getPlannerData(id);
  const { changes } = recalculateDates(data.activities, data.deps);
  if (!changes.length)
    return <EmptyState title="Nenhum ajuste necessário">As datas estão compatíveis com as dependências.</EmptyState>;

  return (
    <Card>
      <CardHeader
        title="Ajustes de datas pelas dependências"
        description="A Baruque recalculou as datas mantendo a duração de cada atividade. Nada muda até você aplicar."
        action={<DataBadge kind="sugestao" />}
      />
      <CardBody>
        <form action={applyRecalculation} className="flex flex-col gap-4">
          <input type="hidden" name="project_id" value={id} />
          <ul className="divide-y divide-salvia">
            {changes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <input type="checkbox" name="ids" value={c.id} defaultChecked className="h-4 w-4 accent-petroleo-800" aria-label={`Aplicar em ${c.name}`} />
                <span className="min-w-48 flex-1 font-semibold text-petroleo-900">{c.name}</span>
                <span className="text-cinza line-through">
                  {formatDate(c.from.start)} – {formatDate(c.from.end)}
                </span>
                <ArrowRight size={14} className="text-cinza" />
                <span className="font-semibold text-petroleo-800">
                  {formatDate(c.to.start)} – {formatDate(c.to.end)}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button type="submit">Aplicar ajustes selecionados</Button>
            <ButtonLink href={`/projetos/${id}/planejador`} variant="ghost">
              Agora não
            </ButtonLink>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
