"use client";

import { HAND, TRIM_SIZES } from "@/lib/trim-sizes";
import { cn } from "@/lib/utils";

const SCALE = 3.2; // px por cm na prévia

/** Silhueta simples de mão adulta (8,5 × 18,5 cm), na mesma escala do livro. */
function Hand() {
  const w = HAND.w * SCALE;
  const h = HAND.h * SCALE;
  const palmH = h * 0.5;
  const fingerW = w / 4.6;
  const fingers = [0.82, 0.95, 1, 0.88];
  return (
    <g fill="#E5B64E" fillOpacity={0.35} stroke="#B08A2E" strokeWidth={1}>
      <rect x={0} y={h - palmH} width={w} height={palmH} rx={fingerW * 0.8} />
      {fingers.map((f, i) => {
        const fh = (h - palmH) * f + fingerW;
        return <rect key={i} x={i * (w / 4) + 1} y={h - palmH - fh + fingerW} width={fingerW} height={fh} rx={fingerW / 2} />;
      })}
      <rect x={-fingerW * 0.9} y={h - palmH * 0.95} width={fingerW} height={palmH * 0.55} rx={fingerW / 2} transform={`rotate(-28 ${-fingerW * 0.4} ${h - palmH * 0.4})`} />
    </g>
  );
}

export function TrimSizePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const maxH = Math.max(...TRIM_SIZES.map((t) => t.h), HAND.h) * SCALE;
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Dimensão do livro">
      <input type="hidden" name="trim_size" value={value} />
      {TRIM_SIZES.map((t) => {
        const on = value === t.key;
        const bw = t.w * SCALE;
        const bh = t.h * SCALE;
        const hw = HAND.w * SCALE;
        const width = bw + hw + 18;
        return (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on ? "" : t.key)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors",
              on ? "border-petroleo-800 bg-petroleo-900 text-creme" : "border-salvia-300 bg-white text-petroleo-900 hover:border-petroleo-600",
            )}
          >
            <svg width={width} height={maxH + 2} viewBox={`-6 -1 ${width} ${maxH + 2}`} aria-hidden className="self-center">
              <g transform={`translate(0 ${maxH - bh})`}>
                <rect width={bw} height={bh} rx={2} fill={on ? "#E5B64E" : "#0D414A"} />
                <rect x={bw * 0.12} y={bh * 0.12} width={bw * 0.76} height={bh * 0.08} rx={1} fill={on ? "#092C33" : "#E5B64E"} opacity={0.7} />
              </g>
              <g transform={`translate(${bw + 14} ${maxH - HAND.h * SCALE})`}>
                <Hand />
              </g>
            </svg>
            <span className="text-sm font-bold">{t.label}</span>
            <span className={cn("text-xs", on ? "text-creme/80" : "text-cinza-700")}>{t.use}</span>
            <span className={cn("text-xs", on ? "text-creme/70" : "text-cinza")}>
              {t.compare}. Cerca de {t.wordsPerPage} palavras por página.
            </span>
          </button>
        );
      })}
    </div>
  );
}
