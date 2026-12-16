import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { ProgressBar } from "@/components/ui/progress";
import { deleteRow, saveBudgetItem, savePerson, saveResource } from "@/lib/actions/planner";
import { getPlannerData } from "@/lib/data/planner";
import { getProject } from "@/lib/data/projects";
import { BUDGET_CATEGORIES, PEOPLE_ROLES, RESOURCE_KINDS } from "@/lib/domain";
import { formatCurrency } from "@/lib/utils";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

export const metadata = { title: "Recursos e orçamento" };

function DeleteButton({ table, id, projectId, label }: { table: string; id: string; projectId: string; label: string }) {
  return (
    <form action={deleteRow}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="project_id" value={projectId} />
      <button className="grid h-8 w-8 place-items-center rounded-md text-cinza hover:bg-perigo/5 hover:text-perigo" aria-label={`Excluir ${label}`}>
        <Trash2 size={14} />
      </button>
    </form>
  );
}

function EditDetails({ children, label }: { children: ReactNode; label: string }) {
  return (
    <details className="group">
      <summary className="grid h-8 w-8 cursor-pointer list-none place-items-center rounded-md text-cinza hover:bg-salvia" aria-label={label}>
        <Pencil size={14} />
      </summary>
      <div className="absolute inset-x-4 z-10 mt-2 rounded-lg border border-salvia-200 bg-white p-3 shadow-lg">{children}</div>
    </details>
  );
}

export default async function ResourcesPage({ params }: PageProps<"/projetos/[id]/planejador/recursos">) {
  const { id } = await params;
  const project = await getProject(id);
  const { people, resources, budget, activities } = await getPlannerData(id);

  const actPlanned = activities.reduce((s, a) => s + (a.cost_planned ?? 0), 0);
  const actActual = activities.reduce((s, a) => s + (a.cost_actual ?? 0), 0);
  // Itens de orçamento ligados a uma atividade já estão contados nela? Não: somamos ambos separadamente e
  // mostramos a origem, para o autor ver de onde vem cada valor.
  const budPlanned = budget.reduce((s, b) => s + b.planned, 0);
  const budActual = budget.reduce((s, b) => s + b.actual, 0);
  const planned = budPlanned + actPlanned;
  const actual = budActual + actActual;
  const available = project.budget_total ?? null;
  const byCategory = Object.entries(BUDGET_CATEGORIES)
    .map(([k, label]) => {
      const items = budget.filter((b) => b.category === k);
      return { k, label, planned: items.reduce((s, b) => s + b.planned, 0), actual: items.reduce((s, b) => s + b.actual, 0) };
    })
    .filter((c) => c.planned || c.actual);
  const personName = new Map(people.map((p) => [p.id, p.name]));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardBody className="py-4">
            <p className="text-xs font-semibold text-cinza">Orçamento disponível</p>
            <p className="mt-1 text-xl font-bold text-petroleo-900">{formatCurrency(available)}</p>
            <p className="text-[11px] text-cinza">informado no briefing</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs font-semibold text-cinza">Previsto</p>
            <p className="mt-1 text-xl font-bold text-petroleo-900">{formatCurrency(planned)}</p>
            <p className="text-[11px] text-cinza">orçamento {formatCurrency(budPlanned)} + atividades {formatCurrency(actPlanned)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs font-semibold text-cinza">Realizado</p>
            <p className="mt-1 text-xl font-bold text-petroleo-900">{formatCurrency(actual)}</p>
            <ProgressBar value={planned ? actual / planned : 0} className="mt-2" tone={actual > planned ? "perigo" : "petroleo"} label="Realizado sobre previsto" />
          </CardBody>
        </Card>
        <Card>
          <CardBody className="py-4">
            <p className="text-xs font-semibold text-cinza">Saldo</p>
            <p className={`mt-1 text-xl font-bold ${available != null && planned > available ? "text-perigo" : "text-petroleo-900"}`}>
              {available != null ? formatCurrency(available - planned) : "—"}
            </p>
            <p className="text-[11px] text-cinza">disponível menos previsto</p>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Pessoas envolvidas" description="Autor, coautores, revisores, leitores críticos, ilustradores, designers." />
          <CardBody className="flex flex-col gap-3">
            <ul className="divide-y divide-salvia">
              {people.map((p) => (
                <li key={p.id} className="relative flex items-center gap-3 py-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-salvia text-sm font-bold text-petroleo-800">{p.name.slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-petroleo-900">{p.name}</p>
                    <p className="text-xs text-cinza">
                      {PEOPLE_ROLES[p.role]}
                      {p.contact ? ` · ${p.contact}` : ""}
                    </p>
                  </div>
                  <EditDetails label={`Editar ${p.name}`}>
                    <PersonForm projectId={id} person={p} />
                  </EditDetails>
                  <DeleteButton table="people" id={p.id} projectId={id} label={p.name} />
                </li>
              ))}
            </ul>
            <PersonForm projectId={id} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recursos e fornecedores" description="Ferramentas, serviços, materiais e fornecedores." />
          <CardBody className="flex flex-col gap-3">
            <ul className="divide-y divide-salvia">
              {resources.map((r) => (
                <li key={r.id} className="relative flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-petroleo-900">{r.name}</p>
                    <p className="text-xs text-cinza">
                      {RESOURCE_KINDS[r.kind]}
                      {r.contact ? ` · ${r.contact}` : ""}
                      {r.estimated_cost ? ` · ${formatCurrency(r.estimated_cost)} estimado` : ""}
                    </p>
                  </div>
                  <EditDetails label={`Editar ${r.name}`}>
                    <ResourceForm projectId={id} resource={r} />
                  </EditDetails>
                  <DeleteButton table="resources" id={r.id} projectId={id} label={r.name} />
                </li>
              ))}
            </ul>
            <ResourceForm projectId={id} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Orçamento" description="Valores previstos e realizados por categoria." />
        <CardBody className="flex flex-col gap-5">
          {byCategory.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {byCategory.map((c) => (
                <div key={c.k} className="rounded-lg bg-creme p-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-petroleo-900">{c.label}</span>
                    <span className="text-cinza-700">
                      {formatCurrency(c.actual)} / {formatCurrency(c.planned)}
                    </span>
                  </div>
                  <ProgressBar value={c.planned ? c.actual / c.planned : c.actual ? 1 : 0} className="mt-2" tone={c.actual > c.planned ? "perigo" : "ouro"} label={c.label} />
                </div>
              ))}
            </div>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs font-bold tracking-wide text-cinza uppercase">
                <tr className="border-b border-salvia">
                  <th className="py-2 pr-2">Descrição</th>
                  <th className="px-2 py-2">Categoria</th>
                  <th className="px-2 py-2">Responsável</th>
                  <th className="px-2 py-2 text-right">Previsto</th>
                  <th className="px-2 py-2 text-right">Realizado</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {budget.map((b) => (
                  <tr key={b.id} className="relative border-b border-salvia/70">
                    <td className="py-2 pr-2">
                      <p className="font-medium text-tinta">{b.description}</p>
                      {b.notes ? <p className="text-xs text-cinza">{b.notes}</p> : null}
                    </td>
                    <td className="px-2 py-2 text-cinza-700">{BUDGET_CATEGORIES[b.category]}</td>
                    <td className="px-2 py-2 text-cinza-700">{b.responsible_id ? personName.get(b.responsible_id) : "—"}</td>
                    <td className="px-2 py-2 text-right">{formatCurrency(b.planned)}</td>
                    <td className="px-2 py-2 text-right">{formatCurrency(b.actual)}</td>
                    <td className="py-2">
                      <div className="flex justify-end">
                        <EditDetails label={`Editar ${b.description}`}>
                          <BudgetForm projectId={id} item={b} people={people} />
                        </EditDetails>
                        <DeleteButton table="budget_items" id={b.id} projectId={id} label={b.description} />
                      </div>
                    </td>
                  </tr>
                ))}
                {activities.filter((a) => a.cost_planned || a.cost_actual).map((a) => (
                  <tr key={a.id} className="border-b border-salvia/70 text-cinza-700">
                    <td className="py-2 pr-2">
                      {a.name} <span className="text-xs text-cinza">(custo da atividade)</span>
                    </td>
                    <td className="px-2 py-2">—</td>
                    <td className="px-2 py-2">{a.assignee_id ? personName.get(a.assignee_id) : "—"}</td>
                    <td className="px-2 py-2 text-right">{formatCurrency(a.cost_planned ?? 0)}</td>
                    <td className="px-2 py-2 text-right">{formatCurrency(a.cost_actual ?? 0)}</td>
                    <td />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <BudgetForm projectId={id} people={people} />
        </CardBody>
      </Card>
    </div>
  );
}

function PersonForm({ projectId, person }: { projectId: string; person?: { id: string; name: string; role: string; contact: string | null } }) {
  return (
    <form action={savePerson} className="grid gap-2 sm:grid-cols-2">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="id" value={person?.id ?? ""} />
      <Input name="name" placeholder="Nome" defaultValue={person?.name} required className="h-9" aria-label="Nome" />
      <Select name="role" defaultValue={person?.role ?? "revisor"} className="h-9" aria-label="Papel">
        {Object.entries(PEOPLE_ROLES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </Select>
      <Input name="contact" placeholder="Contato" defaultValue={person?.contact ?? ""} className="h-9" aria-label="Contato" />
      <Button size="sm" className="h-9">
        {person ? "Salvar" : <><Plus size={14} /> Adicionar</>}
      </Button>
    </form>
  );
}

function ResourceForm({ projectId, resource }: { projectId: string; resource?: { id: string; name: string; kind: string; contact: string | null; estimated_cost: number | null } }) {
  return (
    <form action={saveResource} className="grid gap-2 sm:grid-cols-[1fr_140px_120px_auto]">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="id" value={resource?.id ?? ""} />
      <Input name="name" placeholder="Nome" defaultValue={resource?.name} required className="h-9" aria-label="Nome do recurso" />
      <Select name="kind" defaultValue={resource?.kind ?? "ferramenta"} className="h-9" aria-label="Tipo">
        {Object.entries(RESOURCE_KINDS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </Select>
      <Input name="estimated_cost" placeholder="Custo R$" inputMode="decimal" defaultValue={resource?.estimated_cost ?? ""} className="h-9" aria-label="Custo estimado" />
      <Button size="sm" className="h-9">
        {resource ? "Salvar" : <><Plus size={14} /> Adicionar</>}
      </Button>
      <Input name="contact" placeholder="Contato ou site (opcional)" defaultValue={resource?.contact ?? ""} className="h-9 sm:col-span-4" aria-label="Contato" />
    </form>
  );
}

function BudgetForm({
  projectId,
  item,
  people,
}: {
  projectId: string;
  item?: { id: string; description: string; category: string; planned: number; actual: number; responsible_id: string | null; notes: string | null };
  people: { id: string; name: string }[];
}) {
  return (
    <form action={saveBudgetItem} className="grid gap-2 md:grid-cols-[1fr_170px_150px_110px_110px_auto]">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <Input name="description" placeholder="Descrição (ex.: Revisão ortográfica)" defaultValue={item?.description} required className="h-9" aria-label="Descrição" />
      <Select name="category" defaultValue={item?.category ?? "revisao"} className="h-9" aria-label="Categoria">
        {Object.entries(BUDGET_CATEGORIES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </Select>
      <Select name="responsible_id" defaultValue={item?.responsible_id ?? ""} className="h-9" aria-label="Responsável">
        <option value="">Responsável</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
      <Input name="planned" placeholder="Previsto" inputMode="decimal" defaultValue={item?.planned ?? ""} className="h-9" aria-label="Valor previsto" />
      <Input name="actual" placeholder="Realizado" inputMode="decimal" defaultValue={item?.actual ?? ""} className="h-9" aria-label="Valor realizado" />
      <Button size="sm" className="h-9">
        {item ? "Salvar" : <><Plus size={14} /> Adicionar</>}
      </Button>
      <Input name="notes" placeholder="Observações (opcional)" defaultValue={item?.notes ?? ""} className="h-9 md:col-span-6" aria-label="Observações" />
    </form>
  );
}
