"use client";

import { addDays, diffDays, startOfWeek } from "@/lib/dates";
import { ACTIVITY_STATUS } from "@/lib/domain";
import { effectiveStatus } from "@/lib/planner";
import type { Activity, ActivityDependency, Person, Phase } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import Link from "next/link";
import { useMemo, useState } from "react";

const ROW = 40;
const HEADER = 52;
const LEFT = 280;
const ZOOMS = { dias: 34, semanas: 14, meses: 4.5 } as const;
type Zoom = keyof typeof ZOOMS;

const BAR: Record<string, string> = {
  nao_iniciada: "bg-salvia-300",
  em_andamento: "bg-petroleo-600",
  em_revisao: "bg-info",
  concluida: "bg-sucesso",
  atrasada: "bg-perigo",
  cancelada: "bg-cinza/40",
};

type Row = { type: "phase"; phase: Phase | null; label: string } | { type: "activity"; a: Activity };

export function Gantt({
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
  const [zoom, setZoom] = useState<Zoom>("semanas");
  const px = ZOOMS[zoom];
  const dated = activities.filter((a) => a.start_date && a.end_date);
  const undated = activities.filter((a) => !a.start_date || !a.end_date);

  const { start, days } = useMemo(() => {
    const starts = dated.map((a) => a.start_date!).concat(today);
    const ends = dated.map((a) => a.end_date!).concat(today);
    const s = startOfWeek(addDays(starts.sort()[0], -7));
    const e = addDays(ends.sort().at(-1)!, 21);
    return { start: s, days: Math.max(70, diffDays(s, e) + 1) };
  }, [dated, today]);

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    const byPhase = (pid: string | null) => dated.filter((a) => a.phase_id === pid).sort((a, b) => a.position - b.position || a.start_date!.localeCompare(b.start_date!));
    for (const ph of phases) {
      const list = byPhase(ph.id);
      if (!list.length) continue;
      out.push({ type: "phase", phase: ph, label: ph.name });
      list.forEach((a) => out.push({ type: "activity", a }));
    }
    const loose = byPhase(null).concat(dated.filter((a) => a.phase_id && !phases.some((p) => p.id === a.phase_id)));
    if (loose.length) {
      out.push({ type: "phase", phase: null, label: "Sem etapa" });
      loose.forEach((a) => out.push({ type: "activity", a }));
    }
    return out;
  }, [dated, phases]);

  const rowIndex = new Map<string, number>();
  rows.forEach((r, i) => r.type === "activity" && rowIndex.set(r.a.id, i));
  const x = (iso: string) => diffDays(start, iso) * px;
  const width = days * px;
  const height = rows.length * ROW;
  const personName = new Map(people.map((p) => [p.id, p.name]));

  // Cabeçalho: meses e marcas de semana/dia
  const months: { label: string; left: number; width: number }[] = [];
  const ticks: { label: string; left: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i);
    if (i === 0 || d.endsWith("-01")) {
      const raw = new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
      const label = raw.charAt(0).toUpperCase() + raw.slice(1);
      months.push({ label, left: i * px, width: 0 });
    }
    const dow = new Date(`${d}T12:00:00`).getDay();
    if (zoom === "dias") ticks.push({ label: d.slice(8), left: i * px });
    else if (zoom === "semanas" && dow === 1) ticks.push({ label: d.slice(8), left: i * px });
  }
  months.forEach((m, i) => (m.width = (months[i + 1]?.left ?? width) - m.left));

  if (!dated.length)
    return (
      <p className="rounded-xl border border-dashed border-salvia-300 bg-white/60 p-8 text-center text-sm text-cinza">
        Nenhuma atividade com datas ainda. Defina início e conclusão para vê-las no cronograma.
      </p>
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend />
        <div className="flex rounded-lg bg-salvia p-1 text-sm" role="group" aria-label="Escala do cronograma">
          {(Object.keys(ZOOMS) as Zoom[]).map((z) => (
            <button
              key={z}
              onClick={() => setZoom(z)}
              aria-pressed={zoom === z}
              className={cn("rounded-md px-3 py-1 font-semibold capitalize", zoom === z ? "bg-white text-petroleo-900 shadow-sm" : "text-cinza-700")}
            >
              {z}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-salvia-200 bg-white shadow-[var(--shadow-card)]">
        <div className="relative" style={{ width: LEFT + width, minWidth: "100%" }}>
          {/* Cabeçalho */}
          <div className="sticky top-0 z-20 flex border-b border-salvia-200 bg-white" style={{ height: HEADER }}>
            <div className="sticky left-0 z-30 flex shrink-0 items-end border-r border-salvia-200 bg-white px-4 pb-2 text-xs font-bold tracking-wide text-cinza uppercase" style={{ width: LEFT }}>
              Atividade
            </div>
            <div className="relative" style={{ width }}>
              {months.map((m) => (
                <div key={m.left} className="absolute top-0 truncate border-l border-salvia-200 px-2 pt-1.5 text-xs font-semibold text-petroleo-800" style={{ left: m.left, width: m.width }}>
                  {m.label}
                </div>
              ))}
              {ticks.map((t) => (
                <div key={t.left} className="absolute bottom-1.5 text-[10px] text-cinza" style={{ left: t.left + 2 }}>
                  {t.label}
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex">
            {/* Coluna de nomes */}
            <div className="sticky left-0 z-10 shrink-0 border-r border-salvia-200 bg-white" style={{ width: LEFT }}>
              {rows.map((r, i) =>
                r.type === "phase" ? (
                  <div key={`p-${i}`} className="flex items-center bg-creme px-4 text-xs font-bold tracking-wide text-petroleo-800 uppercase" style={{ height: ROW }}>
                    {r.label}
                  </div>
                ) : (
                  <Link
                    key={r.a.id}
                    href={`/projetos/${projectId}/planejador/atividades/${r.a.id}?voltar=cronograma`}
                    className="flex flex-col justify-center border-b border-salvia/60 px-4 hover:bg-salvia/40"
                    style={{ height: ROW }}
                  >
                    <span className="truncate text-sm font-medium text-tinta">{r.a.name}</span>
                    <span className="truncate text-[11px] text-cinza">
                      {formatDate(r.a.start_date, { day: "2-digit", month: "short" })} – {formatDate(r.a.end_date, { day: "2-digit", month: "short" })}
                      {r.a.assignee_id ? ` · ${personName.get(r.a.assignee_id) ?? ""}` : ""}
                    </span>
                  </Link>
                ),
              )}
            </div>

            {/* Linha do tempo */}
            <div className="relative" style={{ width, height }}>
              {/* Faixas de fundo */}
              {rows.map((r, i) => (
                <div key={i} className={cn("absolute inset-x-0 border-b border-salvia/50", r.type === "phase" && "bg-creme")} style={{ top: i * ROW, height: ROW }} />
              ))}
              {months.map((m) => (
                <div key={m.left} className="absolute inset-y-0 border-l border-salvia-200" style={{ left: m.left }} />
              ))}
              {/* Hoje */}
              <div className="absolute inset-y-0 z-10 w-0.5 bg-ouro-400" style={{ left: x(today) + px / 2 }} title={`Hoje, ${formatDate(today)}`}>
                <span className="absolute -top-0 left-1 rounded bg-ouro-400 px-1 text-[10px] font-bold text-petroleo-950">hoje</span>
              </div>

              {/* Dependências */}
              <svg className="pointer-events-none absolute inset-0 z-10" width={width} height={height} aria-hidden>
                <defs>
                  <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L8,4 L0,8 z" fill="#70858a" />
                  </marker>
                </defs>
                {deps.map((d) => {
                  const ri = rowIndex.get(d.activity_id);
                  const pi = rowIndex.get(d.predecessor_id);
                  if (ri == null || pi == null) return null;
                  const succ = (rows[ri] as { a: Activity }).a;
                  const pred = (rows[pi] as { a: Activity }).a;
                  const x1 = d.kind === "sequencial" ? x(pred.end_date!) + px : x(pred.start_date!);
                  const y1 = pi * ROW + ROW / 2;
                  const x2 = x(succ.start_date!);
                  const y2 = ri * ROW + ROW / 2;
                  const mid = Math.max(x1 + 8, Math.min(x2 - 8, x1 + 12));
                  return (
                    <path
                      key={`${d.predecessor_id}-${d.activity_id}`}
                      d={`M${x1},${y1} H${mid} V${y2} H${x2 - 1}`}
                      fill="none"
                      stroke="#70858a"
                      strokeWidth={1.25}
                      strokeDasharray={d.kind === "paralela" ? "4 3" : undefined}
                      markerEnd="url(#arrow)"
                    />
                  );
                })}
              </svg>

              {/* Barras */}
              {rows.map((r, i) => {
                if (r.type !== "activity") return null;
                const a = r.a;
                const st = effectiveStatus(a, today);
                const left = x(a.start_date!);
                const w = Math.max(px, (diffDays(a.start_date!, a.end_date!) + 1) * px);
                return (
                  <Link
                    key={a.id}
                    href={`/projetos/${projectId}/planejador/atividades/${a.id}?voltar=cronograma`}
                    className={cn(
                      "absolute z-20 flex items-center overflow-hidden rounded-md text-[11px] font-semibold shadow-sm ring-1 ring-black/5 transition hover:brightness-110",
                      BAR[st],
                      st === "nao_iniciada" ? "text-petroleo-900" : "text-white",
                      st === "cancelada" && "line-through",
                    )}
                    style={{ left, width: w, top: i * ROW + 9, height: ROW - 18 }}
                    title={`${a.name} · ${ACTIVITY_STATUS[st]} · ${a.percent_complete}% · ${formatDate(a.start_date)} a ${formatDate(a.end_date)}`}
                  >
                    <span className="absolute inset-y-0 left-0 bg-black/20" style={{ width: `${a.percent_complete}%` }} />
                    {w > 70 ? <span className="relative truncate px-2">{a.percent_complete}%</span> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {undated.length ? (
        <p className="text-sm text-cinza">
          {undated.length} atividade(s) sem datas não aparecem no cronograma:{" "}
          {undated.map((a, i) => (
            <span key={a.id}>
              {i ? ", " : ""}
              <Link href={`/projetos/${projectId}/planejador/atividades/${a.id}?voltar=cronograma`} className="font-semibold text-petroleo-700 hover:underline">
                {a.name}
              </Link>
            </span>
          ))}
          .
        </p>
      ) : null}
    </div>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-cinza-700">
      {(["nao_iniciada", "em_andamento", "em_revisao", "concluida", "atrasada"] as const).map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className={cn("h-2.5 w-5 rounded-sm", BAR[s])} />
          {ACTIVITY_STATUS[s]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg width="22" height="8" aria-hidden>
          <path d="M0,4 H22" stroke="#70858a" />
        </svg>
        Sequencial
      </li>
      <li className="flex items-center gap-1.5">
        <svg width="22" height="8" aria-hidden>
          <path d="M0,4 H22" stroke="#70858a" strokeDasharray="4 3" />
        </svg>
        Paralela
      </li>
    </ul>
  );
}
