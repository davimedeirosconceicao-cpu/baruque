import { diffDays, todayISO } from "@/lib/dates";
import type { VersionPoint } from "@/lib/manuscript/progress";
import { formatDate, formatNumber } from "@/lib/utils";

/**
 * Evolução de palavras (dado real, uma marca por versão) contra a linha do
 * planejado (estimativa linear entre o início e o prazo).
 */
export function EvolutionChart({
  points,
  target,
  start,
  deadline,
}: {
  points: VersionPoint[];
  target: number | null;
  start: string | null;
  deadline: string | null;
}) {
  const today = todayISO();
  const first = [points[0]?.date, start].filter(Boolean).sort()[0] ?? today;
  const last = [today, deadline, points.at(-1)?.date].filter(Boolean).sort().at(-1)!;
  const span = Math.max(1, diffDays(first, last));
  const maxY = Math.max(target ?? 0, ...points.map((p) => p.words), 1000) * 1.08;

  const W = 720;
  const H = 240;
  const pad = { l: 56, r: 16, t: 12, b: 28 };
  const x = (d: string) => pad.l + (diffDays(first, d) / span) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / maxY) * (H - pad.t - pad.b);

  // Linha em degraus: o total só muda quando uma nova versão é enviada
  let path = "";
  points.forEach((p, i) => {
    if (i === 0) path = `M${x(p.date)},${y(p.words)}`;
    else path += ` H${x(p.date)} V${y(p.words)}`;
  });
  if (points.length) path += ` H${x(today)}`;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round((maxY / 1.08) * f));
  const plan = target && start && deadline && deadline > start;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Evolução do número de palavras do manuscrito">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#E4EEEA" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-cinza text-[11px]">
              {formatNumber(t)}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 8} className="fill-cinza text-[11px]">
          {formatDate(first)}
        </text>
        <text x={W - pad.r} y={H - 8} textAnchor="end" className="fill-cinza text-[11px]">
          {formatDate(last)}
        </text>
        {today > first && today < last ? (
          <g>
            <line x1={x(today)} x2={x(today)} y1={pad.t} y2={H - pad.b} stroke="#70858A" strokeDasharray="2 3" />
            <text x={x(today)} y={pad.t + 10} textAnchor="middle" className="fill-cinza text-[10px]">
              hoje
            </text>
          </g>
        ) : null}
        {plan ? <line x1={x(start!)} y1={y(0)} x2={x(deadline!)} y2={y(target!)} stroke="#E5B64E" strokeWidth={2} strokeDasharray="6 4" /> : null}
        {path ? <path d={path} fill="none" stroke="#0D414A" strokeWidth={2.5} strokeLinejoin="round" /> : null}
        {points.map((p) => (
          <circle key={p.date} cx={x(p.date)} cy={y(p.words)} r={4} fill="#0D414A" stroke="#fff" strokeWidth={1.5}>
            <title>{`${formatDate(p.date)}: ${formatNumber(p.words)} palavras`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-cinza">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-5 bg-petroleo-800" /> Palavras no manuscrito (dado real)
        </span>
        {plan ? (
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-5 border-t-2 border-dashed border-ouro-400" /> Ritmo planejado até o prazo (estimativa)
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
