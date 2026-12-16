"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export type PickGroup = { label?: string; options: readonly string[] };

/**
 * Lista fechada com seleção múltipla (chips). Envia um input hidden por valor
 * escolhido, com o mesmo `name`, quando `name` é informado.
 */
export function MultiPick({
  name,
  groups,
  value,
  onChange,
  empty,
  id,
}: {
  name?: string;
  groups: PickGroup[];
  value: string[];
  onChange: (v: string[]) => void;
  empty?: string;
  id?: string;
}) {
  const visible = groups.filter((g) => g.options.length > 0);
  const known = new Set(visible.flatMap((g) => g.options));
  // valores antigos fora da lista continuam visíveis para poderem ser removidos
  const legacy = value.filter((v) => !known.has(v));
  const all = legacy.length ? [...visible, { label: "Valores anteriores", options: legacy }] : visible;

  function toggle(o: string) {
    onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  }

  return (
    <div id={id} className="flex flex-col gap-3">
      {name ? value.map((v) => <input key={v} type="hidden" name={name} value={v} />) : null}
      {all.length === 0 && empty ? <p className="rounded-lg bg-salvia/50 px-3 py-2 text-sm text-cinza-700">{empty}</p> : null}
      {all.map((g, i) => (
        <div key={g.label ?? i} className="flex flex-col gap-1.5">
          {g.label ? <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cinza">{g.label}</p> : null}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={g.label}>
            {g.options.map((o) => {
              const on = value.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(o)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors",
                    on
                      ? "border-petroleo-800 bg-petroleo-900 text-creme"
                      : "border-salvia-300 bg-white text-petroleo-800 hover:border-petroleo-600",
                  )}
                >
                  {on ? <Check size={13} /> : null}
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
