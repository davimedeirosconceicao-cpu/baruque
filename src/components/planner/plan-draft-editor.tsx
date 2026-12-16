"use client";

import { applyPlanDraft } from "@/lib/actions/planner";
import { addDays, diffDays } from "@/lib/dates";
import { PRIORITIES } from "@/lib/domain";
import type { PlanDraft } from "@/lib/planner";
import { formatDate, formatNumber } from "@/lib/utils";
import { AlertTriangle, Check, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DataBadge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Input } from "../ui/form";

export function PlanDraftEditor({ projectId, suggestionId, initial }: { projectId: string; suggestionId: string; initial: PlanDraft }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function update(key: string, patch: Partial<PlanDraft["activities"][number]>) {
    setDraft((d) => ({ ...d, activities: d.activities.map((a) => (a.key === key ? { ...a, ...patch } : a)) }));
  }

  // Ao mover o início, mantém a duração
  function moveStart(key: string, iso: string) {
    const a = draft.activities.find((x) => x.key === key)!;
    const dur = diffDays(a.start_date, a.end_date);
    update(key, { start_date: iso, end_date: addDays(iso, dur) });
  }

  const included = draft.activities.filter((a) => a.include);
  const end = included.reduce((m, a) => (a.end_date > m ? a.end_date : m), included[0]?.start_date ?? "");
  const nameOf = new Map(draft.activities.map((a) => [a.key, a.name]));

  function approve() {
    setError(null);
    start(async () => {
      const r = await applyPlanDraft(projectId, suggestionId, draft);
      if (r?.error) setError(r.error);
      else router.push(`/projetos/${projectId}/planejador?aprovado=1`);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader
          eyebrow="Planejamento assistido"
          title="Revise antes de aprovar"
          description="Edite nomes e datas, desmarque o que não faz sentido. Depois de aprovado, tudo continua editável no planejador."
          action={<DataBadge kind="sugestao" />}
        />
        <CardBody className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-salvia/60 p-4 text-sm">
            <p className="mb-2 flex items-center gap-2 font-semibold text-petroleo-900">
              <Info size={16} /> Premissas usadas
            </p>
            <ul className="list-disc space-y-1 pl-5 text-cinza-700">
              {draft.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            {draft.warnings.map((w) => (
              <p key={w} className="flex gap-2 rounded-lg bg-alerta/10 p-3 text-sm text-petroleo-900">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-alerta" />
                {w}
              </p>
            ))}
            <div className="rounded-lg border border-salvia-200 p-4 text-sm">
              <p className="text-cinza">Atividades selecionadas</p>
              <p className="text-xl font-bold text-petroleo-900">
                {included.length} de {draft.activities.length}
              </p>
              <p className="mt-2 text-cinza">Término projetado</p>
              <p className="text-xl font-bold text-petroleo-900">{formatDate(end)}</p>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-creme text-left text-xs font-bold tracking-wide text-cinza uppercase">
            <tr>
              <th className="w-10 px-4 py-3" />
              <th className="px-2 py-3">Atividade</th>
              <th className="px-2 py-3">Início</th>
              <th className="px-2 py-3">Conclusão</th>
              <th className="px-2 py-3">Depende de</th>
              <th className="px-2 py-3">Prioridade</th>
            </tr>
          </thead>
          <tbody>
            {draft.phases.map((ph) => (
              <PhaseRows key={ph} phase={ph}>
                {draft.activities
                  .filter((a) => a.phase === ph)
                  .map((a) => (
                    <tr key={a.key} className={`border-t border-salvia ${a.include ? "" : "opacity-45"}`}>
                      <td className="px-4 py-2 align-top">
                        <input type="checkbox" checked={a.include} onChange={(e) => update(a.key, { include: e.target.checked })} className="mt-2.5 h-4 w-4 accent-petroleo-800" aria-label={`Incluir ${a.name}`} />
                      </td>
                      <td className="px-2 py-2 align-top">
                        <Input value={a.name} onChange={(e) => update(a.key, { name: e.target.value })} className="h-9" aria-label="Nome da atividade" />
                        <p className="mt-1 text-xs text-cinza">
                          {a.description}
                          {a.word_target ? ` Meta: ${formatNumber(a.word_target)} palavras.` : ""}
                        </p>
                      </td>
                      <td className="px-2 py-2 align-top">
                        <Input type="date" value={a.start_date} onChange={(e) => e.target.value && moveStart(a.key, e.target.value)} className="h-9 w-40" aria-label="Início" />
                      </td>
                      <td className="px-2 py-2 align-top">
                        <Input type="date" value={a.end_date} min={a.start_date} onChange={(e) => e.target.value && update(a.key, { end_date: e.target.value })} className="h-9 w-40" aria-label="Conclusão" />
                      </td>
                      <td className="px-2 py-2 align-top text-xs text-cinza-700">
                        {a.depends_on.length
                          ? a.depends_on.map((d) => `${nameOf.get(d.key)} (${d.kind})`).join("; ")
                          : "Independente"}
                      </td>
                      <td className="px-2 py-2 align-top text-xs font-semibold text-cinza-700">{PRIORITIES[a.priority]}</td>
                    </tr>
                  ))}
              </PhaseRows>
            ))}
          </tbody>
        </table>
      </Card>

      {error ? <p className="rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="gold" onClick={approve} disabled={pending || !included.length}>
          <Check size={16} /> {pending ? "Criando planejamento…" : `Aprovar e criar ${included.length} atividades`}
        </Button>
      </div>
    </div>
  );
}

function PhaseRows({ phase, children }: { phase: string; children: React.ReactNode }) {
  return (
    <>
      <tr className="border-t border-salvia bg-creme/60">
        <td colSpan={6} className="px-4 py-2 text-xs font-bold tracking-wide text-petroleo-800 uppercase">
          {phase}
        </td>
      </tr>
      {children}
    </>
  );
}
