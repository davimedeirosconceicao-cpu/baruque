"use client";

import { saveActivity } from "@/lib/actions/planner";
import { durationInclusive } from "@/lib/dates";
import { ACTIVITY_STATUS, PRIORITIES } from "@/lib/domain";
import type { Activity, ActivityDependency, Person, Phase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useActionState, useState } from "react";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Field, Input, Select, Textarea } from "../ui/form";

const KINDS = [
  { v: "independente", label: "Independente", hint: "Não depende de nenhuma outra atividade." },
  { v: "sequencial", label: "Sequencial", hint: "Só começa depois que as predecessoras terminarem." },
  { v: "paralela", label: "Paralela", hint: "Pode acontecer junto com as predecessoras, começando com elas." },
] as const;

export function ActivityForm({
  projectId,
  activity,
  phases,
  people,
  activities,
  deps,
  back,
  defaultPhase,
}: {
  projectId: string;
  activity: Activity | null;
  phases: Phase[];
  people: Person[];
  activities: Activity[];
  deps: ActivityDependency[];
  back: string;
  defaultPhase?: string | null;
}) {
  const [state, action, pending] = useActionState(saveActivity, undefined);
  const a = activity;
  const myDeps = a ? deps.filter((d) => d.activity_id === a.id) : [];
  const [kind, setKind] = useState<string>(myDeps[0]?.kind ?? "independente");
  const [start, setStart] = useState(a?.start_date ?? "");
  const [end, setEnd] = useState(a?.end_date ?? "");
  const [status, setStatus] = useState(a?.status ?? "nao_iniciada");
  const others = activities.filter((x) => x.id !== a?.id);
  const duration = start && end && end >= start ? durationInclusive(start, end) : (a?.duration_days ?? "");

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="id" value={a?.id ?? ""} />
      <input type="hidden" name="back" value={back} />

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title={a ? "Editar atividade" : "Nova atividade"} />
          <CardBody className="grid gap-5 md:grid-cols-2">
            <Field label="Nome" htmlFor="name" className="md:col-span-2">
              <Input id="name" name="name" required defaultValue={a?.name ?? ""} autoFocus={!a} />
            </Field>
            <Field label="Descrição" htmlFor="description" className="md:col-span-2">
              <Textarea id="description" name="description" rows={3} defaultValue={a?.description ?? ""} />
            </Field>
            <Field label="Etapa" htmlFor="phase_id">
              <Select id="phase_id" name="phase_id" defaultValue={a?.phase_id ?? defaultPhase ?? ""}>
                <option value="">Sem etapa</option>
                {phases.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Responsável" htmlFor="assignee_id" hint={people.length ? undefined : "Cadastre pessoas em Recursos e orçamento."}>
              <Select id="assignee_id" name="assignee_id" defaultValue={a?.assignee_id ?? ""}>
                <option value="">Ninguém definido</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Data de início" htmlFor="start_date">
              <Input id="start_date" name="start_date" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="Data de conclusão" htmlFor="end_date">
              <Input id="end_date" name="end_date" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
            </Field>
            <Field label="Duração (dias)" htmlFor="duration_days" hint="Calculada pelas datas. Preencha só uma data e a duração para calcular a outra.">
              <Input id="duration_days" name="duration_days" inputMode="numeric" key={String(duration)} defaultValue={duration} readOnly={Boolean(start && end)} />
            </Field>
            <Field label="Prioridade" htmlFor="priority">
              <Select id="priority" name="priority" defaultValue={a?.priority ?? "media"}>
                {Object.entries(PRIORITIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Recursos necessários" htmlFor="resources_needed" className="md:col-span-2">
              <Input id="resources_needed" name="resources_needed" defaultValue={a?.resources_needed ?? ""} placeholder="Ex.: revisor, assinatura do editor de texto" />
            </Field>
            <Field label="Custo previsto (R$)" htmlFor="cost_planned">
              <Input id="cost_planned" name="cost_planned" inputMode="decimal" defaultValue={a?.cost_planned ?? ""} />
            </Field>
            <Field label="Custo realizado (R$)" htmlFor="cost_actual">
              <Input id="cost_actual" name="cost_actual" inputMode="decimal" defaultValue={a?.cost_actual ?? ""} />
            </Field>
            <Field
              label="Meta de palavras ligada ao manuscrito"
              htmlFor="word_target"
              hint="Opcional. Quando preenchida, o progresso desta atividade vem do manuscrito enviado."
              className="md:col-span-2"
            >
              <Input id="word_target" name="word_target" inputMode="numeric" defaultValue={a?.word_target ?? ""} />
            </Field>
            <Field label="Observações" htmlFor="notes" className="md:col-span-2">
              <Textarea id="notes" name="notes" rows={3} defaultValue={a?.notes ?? ""} />
            </Field>
          </CardBody>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Andamento" />
          <CardBody className="flex flex-col gap-4">
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                {Object.entries(ACTIVITY_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Percentual de conclusão" htmlFor="percent_complete">
              <Input
                id="percent_complete"
                name="percent_complete"
                type="number"
                min={0}
                max={100}
                step={5}
                key={status === "concluida" ? "100" : "p"}
                defaultValue={status === "concluida" ? 100 : (a?.percent_complete ?? 0)}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Dependências" />
          <CardBody className="flex flex-col gap-3">
            <div role="radiogroup" aria-label="Tipo de dependência" className="flex flex-col gap-2">
              {KINDS.map((k) => (
                <label
                  key={k.v}
                  className={cn("cursor-pointer rounded-lg border p-3 text-sm", kind === k.v ? "border-petroleo-700 bg-salvia/60" : "border-salvia-300")}
                >
                  <input type="radio" name="dependency_kind" value={k.v} checked={kind === k.v} onChange={() => setKind(k.v)} className="sr-only" />
                  <span className="font-semibold text-petroleo-900">{k.label}</span>
                  <span className="block text-xs text-cinza">{k.hint}</span>
                </label>
              ))}
            </div>
            {kind !== "independente" ? (
              <fieldset className="max-h-64 overflow-auto rounded-lg border border-salvia-300 p-2">
                <legend className="px-1 text-xs font-semibold text-cinza-700">Predecessoras</legend>
                {others.length ? (
                  others.map((o) => (
                    <label key={o.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-salvia/50">
                      <input type="checkbox" name="predecessors" value={o.id} defaultChecked={myDeps.some((d) => d.predecessor_id === o.id)} className="h-4 w-4 accent-petroleo-800" />
                      <span className="truncate">{o.name}</span>
                    </label>
                  ))
                ) : (
                  <p className="p-2 text-xs text-cinza">Não há outras atividades.</p>
                )}
              </fieldset>
            ) : null}
            <p className="text-xs text-cinza">Se as datas ficarem incompatíveis, o cronograma propõe os ajustes para você aprovar.</p>
          </CardBody>
        </Card>

        {state?.error ? <p role="alert" className="rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">{state.error}</p> : null}
        <Button type="submit" size="lg" className="justify-center" disabled={pending}>
          {pending ? "Salvando…" : "Salvar atividade"}
        </Button>
      </div>
    </form>
  );
}
