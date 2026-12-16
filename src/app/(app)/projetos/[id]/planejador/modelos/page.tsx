import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { applyTemplate, deleteTemplate, saveTemplate } from "@/lib/actions/planner";
import { getPlannerData } from "@/lib/data/planner";
import { todayISO } from "@/lib/dates";
import type { TemplateData } from "@/lib/planner";
import { requireUser } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Trash2 } from "lucide-react";

export const metadata = { title: "Modelos de planejamento" };

export default async function TemplatesPage({ params }: PageProps<"/projetos/[id]/planejador/modelos">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const [{ data }, planner] = await Promise.all([
    supabase.from("plan_templates").select("*").order("created_at", { ascending: false }),
    getPlannerData(id),
  ]);
  const templates = (data ?? []) as { id: string; name: string; description: string | null; data: TemplateData; created_at: string }[];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card>
        <CardHeader title="Seus modelos" description="Planejamentos salvos que podem ser reaplicados em qualquer livro, com novas datas." />
        <CardBody>
          {templates.length ? (
            <ul className="flex flex-col gap-3">
              {templates.map((t) => (
                <li key={t.id} className="rounded-xl border border-salvia-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-petroleo-900">{t.name}</p>
                      <p className="text-xs text-cinza">
                        {t.data.phases.length} etapas · {t.data.activities.length} atividades · salvo em {formatDate(t.created_at)}
                      </p>
                      {t.description ? <p className="mt-1 text-sm text-cinza-700">{t.description}</p> : null}
                    </div>
                    <form action={deleteTemplate}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="project_id" value={id} />
                      <button className="grid h-8 w-8 place-items-center rounded-md text-cinza hover:text-perigo" aria-label={`Excluir modelo ${t.name}`}>
                        <Trash2 size={14} />
                      </button>
                    </form>
                  </div>
                  <form action={applyTemplate} className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="template_id" value={t.id} />
                    <input type="hidden" name="project_id" value={id} />
                    <label className="flex flex-col gap-1 text-xs font-semibold text-cinza-700">
                      Começar em
                      <Input type="date" name="start_date" defaultValue={todayISO()} className="h-9 w-44" />
                    </label>
                    <Button size="sm" variant="secondary">
                      Aplicar neste livro
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum modelo salvo">Monte um planejamento que funcione para você e salve-o como modelo para os próximos livros.</EmptyState>
          )}
          <p className="mt-4 text-xs text-cinza">Ao aplicar, o modelo vira uma sugestão para revisar. Nada é criado sem a sua aprovação.</p>
        </CardBody>
      </Card>
      <Card className="self-start">
        <CardHeader title="Salvar o planejamento atual" description={`${planner.activities.length} atividades em ${planner.phases.length} etapas.`} />
        <CardBody>
          <form action={saveTemplate} className="flex flex-col gap-3">
            <input type="hidden" name="project_id" value={id} />
            <Field label="Nome do modelo" htmlFor="tpl-name">
              <Input id="tpl-name" name="name" required placeholder="Ex.: Romance de fantasia, 9 meses" />
            </Field>
            <Field label="Descrição" htmlFor="tpl-desc">
              <Input id="tpl-desc" name="description" />
            </Field>
            <Button disabled={!planner.activities.length}>Salvar como modelo</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
