import { Gantt } from "@/components/planner/gantt";
import { PlanEmpty } from "@/components/planner/plan-empty";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { getPendingSuggestions, getPlannerData } from "@/lib/data/planner";
import { getProject } from "@/lib/data/projects";
import { todayISO } from "@/lib/dates";
import { isLate, recalculateDates } from "@/lib/planner";
import { requireUser } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { AlertTriangle, Wand2 } from "lucide-react";

export const metadata = { title: "Cronograma" };

export default async function SchedulePage({ params }: PageProps<"/projetos/[id]/planejador">) {
  const { id } = await params;
  const project = await getProject(id);
  const data = await getPlannerData(id);
  const pending = await getPendingSuggestions(id, "plano_inicial");
  const { supabase } = await requireUser();
  const today = todayISO();

  if (!data.activities.length && !data.phases.length) {
    const { count } = await supabase.from("plan_templates").select("id", { count: "exact", head: true });
    return (
      <div className="flex flex-col gap-5">
        {pending[0] ? <PendingBanner projectId={id} suggestionId={pending[0].id} /> : null}
        <PlanEmpty project={project} hasTemplates={(count ?? 0) > 0} />
      </div>
    );
  }

  const { changes, cycle } = recalculateDates(data.activities, data.deps);
  const active = data.activities.filter((a) => a.status !== "cancelada");
  const done = active.filter((a) => a.status === "concluida").length;
  const late = active.filter((a) => isLate(a, today)).length;
  const end = active.map((a) => a.end_date).filter(Boolean).sort().at(-1) ?? null;

  return (
    <div className="flex flex-col gap-5">
      {pending[0] ? <PendingBanner projectId={id} suggestionId={pending[0].id} /> : null}
      {changes.length || cycle ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-alerta/30 bg-alerta/10 p-4 text-sm">
          <p className="flex items-start gap-2 text-petroleo-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-alerta" />
            {cycle
              ? "Há dependências em ciclo. Revise as predecessoras das atividades."
              : `${changes.length} atividade(s) começam antes do que as dependências permitem.`}
          </p>
          {!cycle ? (
            <ButtonLink href={`/projetos/${id}/planejador/recalcular`} size="sm" variant="secondary">
              Revisar ajustes de datas
            </ButtonLink>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ["Atividades", `${active.length}`],
          ["Concluídas", `${done} de ${active.length}`],
          ["Atrasadas", `${late}`],
          ["Término planejado", formatDate(end)],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardBody className="py-4">
              <p className="text-xs font-semibold text-cinza">{label}</p>
              <p className={`mt-1 text-xl font-bold ${label === "Atrasadas" && late ? "text-perigo" : "text-petroleo-900"}`}>{value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Gantt projectId={id} phases={data.phases} activities={data.activities} deps={data.deps} people={data.people} today={today} />
    </div>
  );
}

function PendingBanner({ projectId, suggestionId }: { projectId: string; suggestionId: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ouro-300 bg-ouro-50 p-4 text-sm">
      <p className="flex items-center gap-2 text-petroleo-900">
        <Wand2 size={18} className="text-ouro-500" /> Há um planejamento sugerido aguardando a sua revisão.
      </p>
      <ButtonLink href={`/projetos/${projectId}/planejador/sugestao?s=${suggestionId}`} size="sm" variant="gold">
        Revisar sugestão
      </ButtonLink>
    </div>
  );
}
