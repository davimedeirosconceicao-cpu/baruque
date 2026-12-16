"use client";

import { createPhase, deletePhase, duplicateActivity, moveActivity, movePhase, quickUpdateActivity, renamePhase } from "@/lib/actions/planner";
import { ACTIVITY_STATUS, PRIORITIES, type ActivityStatus } from "@/lib/domain";
import { effectiveStatus, isLate } from "@/lib/planner";
import type { Activity, ActivityDependency, Person, Phase } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Badge, type Tone } from "../ui/badge";
import { Button, ButtonLink } from "../ui/button";
import { Input, Select } from "../ui/form";

const STATUS_TONE: Record<ActivityStatus, Tone> = {
  nao_iniciada: "neutral",
  em_andamento: "info",
  em_revisao: "gold",
  concluida: "success",
  atrasada: "danger",
  cancelada: "neutral",
};
const PRIORITY_ORDER = { urgente: 0, alta: 1, media: 2, baixa: 3 } as const;

export function ActivityList({
  projectId,
  phases,
  activities,
  deps,
  people,
  today,
}: {
  projectId: string;
  phases: Phase[];
  activities: Activity[];
  deps: ActivityDependency[];
  people: Person[];
  today: string;
}) {
  const [status, setStatus] = useState<string>("todas");
  const [assignee, setAssignee] = useState<string>("todos");
  const [sort, setSort] = useState<"manual" | "prazo" | "prioridade">("manual");
  const [, start] = useTransition();
  const base = `/projetos/${projectId}/planejador`;
  const personName = new Map(people.map((p) => [p.id, p.name]));
  const depCount = new Map<string, number>();
  deps.forEach((d) => depCount.set(d.activity_id, (depCount.get(d.activity_id) ?? 0) + 1));

  const filtered = useMemo(() => {
    let list = activities.filter((a) => {
      const st = effectiveStatus(a, today);
      if (status !== "todas" && st !== status) return false;
      if (assignee === "ninguem" && a.assignee_id) return false;
      if (assignee !== "todos" && assignee !== "ninguem" && a.assignee_id !== assignee) return false;
      return true;
    });
    if (sort === "prazo") list = [...list].sort((a, b) => (a.end_date ?? "9999").localeCompare(b.end_date ?? "9999"));
    if (sort === "prioridade") list = [...list].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || (a.end_date ?? "9999").localeCompare(b.end_date ?? "9999"));
    if (sort === "manual") list = [...list].sort((a, b) => a.position - b.position);
    return list;
  }, [activities, status, assignee, sort, today]);

  const groups = [
    ...phases.map((p) => ({ phase: p as Phase | null, items: filtered.filter((a) => a.phase_id === p.id) })),
    { phase: null, items: filtered.filter((a) => !a.phase_id || !phases.some((p) => p.id === a.phase_id)) },
  ];

  const update = (a: Activity, patch: Parameters<typeof quickUpdateActivity>[2]) =>
    start(() => quickUpdateActivity(a.id, projectId, patch).then(() => undefined));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-salvia-200 bg-white p-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-cinza-700">
          Status
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-44">
            <option value="todas">Todos</option>
            {Object.entries(ACTIVITY_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-cinza-700">
          Responsável
          <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="h-9 w-44">
            <option value="todos">Todos</option>
            <option value="ninguem">Sem responsável</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-cinza-700">
          Ordenar por
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 w-44">
            <option value="manual">Ordem definida</option>
            <option value="prazo">Prazo</option>
            <option value="prioridade">Prioridade</option>
          </Select>
        </label>
        <p className="ml-auto self-center text-xs text-cinza">
          {filtered.length} de {activities.length} atividades
        </p>
      </div>

      {groups.map(({ phase, items }, gi) => {
        if (!phase && !items.length) return null;
        return (
          <section key={phase?.id ?? "sem-etapa"} className="overflow-hidden rounded-[var(--radius-card)] border border-salvia-200 bg-white shadow-[var(--shadow-card)]">
            <header className="flex flex-wrap items-center gap-2 border-b border-salvia bg-creme/70 px-4 py-2.5">
              {phase ? <PhaseHeader projectId={projectId} phase={phase} index={gi} total={phases.length} count={activities.filter((a) => a.phase_id === phase.id).length} /> : <h3 className="text-sm font-bold text-petroleo-900">Sem etapa</h3>}
              <ButtonLink href={`${base}/atividades/nova${phase ? `?etapa=${phase.id}` : ""}`} size="sm" variant="ghost" className="ml-auto">
                <Plus size={14} /> Atividade
              </ButtonLink>
            </header>
            {items.length ? (
              <ul className="divide-y divide-salvia">
                {items.map((a) => {
                  const st = effectiveStatus(a, today);
                  const late = isLate(a, today);
                  return (
                    <li key={a.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`${base}/atividades/${a.id}`} className="font-semibold text-petroleo-900 hover:underline">
                            {a.name}
                          </Link>
                          <Badge tone={STATUS_TONE[st]}>{ACTIVITY_STATUS[st]}</Badge>
                          {a.priority === "alta" || a.priority === "urgente" ? <Badge tone="warning">{PRIORITIES[a.priority]}</Badge> : null}
                          {depCount.get(a.id) ? (
                            <span className="inline-flex items-center gap-1 text-xs text-cinza" title="Possui predecessoras">
                              <Link2 size={12} /> {depCount.get(a.id)}
                            </span>
                          ) : null}
                        </div>
                        <p className={cn("mt-1 text-xs", late ? "font-semibold text-perigo" : "text-cinza")}>
                          {a.start_date || a.end_date ? `${formatDate(a.start_date)} – ${formatDate(a.end_date)}` : "Sem datas"}
                          {a.assignee_id ? ` · ${personName.get(a.assignee_id)}` : ""}
                          {a.cost_planned ? ` · ${formatCurrency(a.cost_planned)} previsto` : ""}
                          {a.word_target ? ` · meta de ${a.word_target.toLocaleString("pt-BR")} palavras` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={a.status}
                          onChange={(e) => update(a, { status: e.target.value as ActivityStatus })}
                          className="h-8 rounded-md border border-salvia-300 bg-white px-2 text-xs font-semibold"
                          aria-label={`Status de ${a.name}`}
                        >
                          {Object.entries(ACTIVITY_STATUS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                        <label className="flex items-center gap-1 text-xs text-cinza-700">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={10}
                            defaultValue={a.percent_complete}
                            key={a.percent_complete}
                            onBlur={(e) => Number(e.target.value) !== a.percent_complete && update(a, { percent_complete: Math.max(0, Math.min(100, Number(e.target.value))) })}
                            className="h-8 w-16 rounded-md border border-salvia-300 px-2 text-xs"
                            aria-label={`Percentual de ${a.name}`}
                          />
                          %
                        </label>
                        <RowActions projectId={projectId} a={a} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-4 text-sm text-cinza">Nenhuma atividade {status !== "todas" || assignee !== "todos" ? "com esses filtros" : "nesta etapa"}.</p>
            )}
          </section>
        );
      })}

      <form action={createPhase} className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-salvia-300 p-3">
        <input type="hidden" name="project_id" value={projectId} />
        <Input name="name" placeholder="Nome da nova etapa (ex.: Pesquisa histórica)" className="h-9 max-w-sm" required />
        <Button size="sm" variant="secondary">
          <Plus size={14} /> Criar etapa
        </Button>
      </form>
    </div>
  );
}

function RowActions({ projectId, a }: { projectId: string; a: Activity }) {
  const hidden = (
    <>
      <input type="hidden" name="id" value={a.id} />
      <input type="hidden" name="project_id" value={projectId} />
    </>
  );
  const btn = "grid h-8 w-8 place-items-center rounded-md text-cinza-700 hover:bg-salvia";
  return (
    <div className="flex items-center">
      <form action={moveActivity}>
        {hidden}
        <input type="hidden" name="dir" value="-1" />
        <button className={btn} aria-label="Mover para cima" title="Mover para cima">
          <ArrowUp size={14} />
        </button>
      </form>
      <form action={moveActivity}>
        {hidden}
        <input type="hidden" name="dir" value="1" />
        <button className={btn} aria-label="Mover para baixo" title="Mover para baixo">
          <ArrowDown size={14} />
        </button>
      </form>
      <Link href={`/projetos/${projectId}/planejador/atividades/${a.id}`} className={btn} aria-label="Editar" title="Editar">
        <Pencil size={14} />
      </Link>
      <form action={duplicateActivity}>
        {hidden}
        <button className={btn} aria-label="Duplicar" title="Duplicar">
          <Copy size={14} />
        </button>
      </form>
    </div>
  );
}

function PhaseHeader({ projectId, phase, index, total, count }: { projectId: string; phase: Phase; index: number; total: number; count: number }) {
  const [editing, setEditing] = useState(false);
  const hidden = (
    <>
      <input type="hidden" name="id" value={phase.id} />
      <input type="hidden" name="project_id" value={projectId} />
    </>
  );
  if (editing)
    return (
      <form action={async (fd) => { await renamePhase(fd); setEditing(false); }} className="flex items-center gap-2">
        {hidden}
        <Input name="name" defaultValue={phase.name} className="h-8 w-64" autoFocus />
        <Button size="sm">Salvar</Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
          Cancelar
        </Button>
      </form>
    );
  return (
    <div className="flex items-center gap-1">
      <h3 className="text-sm font-bold text-petroleo-900">{phase.name}</h3>
      <details className="relative">
        <summary className="grid h-7 w-7 cursor-pointer list-none place-items-center rounded-md text-cinza hover:bg-salvia" aria-label={`Opções da etapa ${phase.name}`}>
          <ChevronDown size={14} />
        </summary>
        <div className="absolute left-0 z-20 mt-1 flex w-56 flex-col rounded-lg border border-salvia-200 bg-white p-1 text-sm shadow-lg">
          <button className="rounded px-3 py-2 text-left hover:bg-salvia" onClick={() => setEditing(true)}>
            Renomear
          </button>
          {index > 0 ? (
            <form action={movePhase}>
              {hidden}
              <input type="hidden" name="dir" value="-1" />
              <button className="w-full rounded px-3 py-2 text-left hover:bg-salvia">Mover para cima</button>
            </form>
          ) : null}
          {index < total - 1 ? (
            <form action={movePhase}>
              {hidden}
              <input type="hidden" name="dir" value="1" />
              <button className="w-full rounded px-3 py-2 text-left hover:bg-salvia">Mover para baixo</button>
            </form>
          ) : null}
          <form action={deletePhase}>
            {hidden}
            <button className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-perigo hover:bg-perigo/5">
              <Trash2 size={13} /> Excluir etapa {count ? "(atividades ficam sem etapa)" : ""}
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
