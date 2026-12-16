"use client";

import { Button } from "@/components/ui/button";
import { DataBadge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/form";
import { saveGoals } from "@/lib/actions/manuscript";
import { diffDays } from "@/lib/dates";
import type { WritingGoals } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { Calculator, Save } from "lucide-react";
import { useState } from "react";

type Values = Record<"total_words" | "daily_words" | "weekly_words" | "monthly_words" | "words_per_chapter" | "start_date" | "deadline" | "words_per_page", string>;

export function GoalsForm({ projectId, goals, defaults }: { projectId: string; goals: WritingGoals | null; defaults: Partial<Values> }) {
  const init = (k: keyof Values) => String(goals?.[k] ?? defaults[k] ?? "");
  const [v, setV] = useState<Values>({
    total_words: init("total_words"),
    daily_words: init("daily_words"),
    weekly_words: init("weekly_words"),
    monthly_words: init("monthly_words"),
    words_per_chapter: init("words_per_chapter"),
    start_date: init("start_date"),
    deadline: init("deadline"),
    words_per_page: init("words_per_page") || "250",
  });
  const [calculated, setCalculated] = useState(false);
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  const total = Number(v.total_words);
  const days = v.start_date && v.deadline ? diffDays(v.start_date, v.deadline) : 0;
  const canCalc = total > 0 && days > 0;

  function calculate() {
    if (!canCalc) return;
    const weekly = Math.ceil((total / days) * 7);
    setV((p) => ({
      ...p,
      weekly_words: String(weekly),
      daily_words: String(Math.ceil(weekly / 6)), // seis dias de escrita, um de descanso
      monthly_words: String(Math.ceil((total / days) * 30.4)),
    }));
    setCalculated(true);
  }

  return (
    <form action={saveGoals} className="flex flex-col gap-6">
      <input type="hidden" name="project_id" value={projectId} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Meta total de palavras" htmlFor="g-total" hint={defaults.total_words && !goals ? "Sugerido pelo briefing do livro" : undefined}>
          <Input id="g-total" name="total_words" type="number" min={0} step={500} value={v.total_words} onChange={set("total_words")} />
        </Field>
        <Field label="Início" htmlFor="g-start">
          <Input id="g-start" name="start_date" type="date" value={v.start_date} onChange={set("start_date")} />
        </Field>
        <Field label="Prazo da primeira versão" htmlFor="g-deadline">
          <Input id="g-deadline" name="deadline" type="date" value={v.deadline} onChange={set("deadline")} />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-salvia/60 p-4 text-sm">
        <Button type="button" variant="secondary" size="sm" onClick={calculate} disabled={!canCalc}>
          <Calculator size={14} /> Calcular metas pelo prazo
        </Button>
        <p className="text-cinza">
          {canCalc
            ? `${formatNumber(total)} palavras em ${days} dias: cerca de ${formatNumber(Math.ceil((total / days) * 7))} por semana.`
            : "Preencha a meta total, o início e o prazo para calcular as metas diária, semanal e mensal."}
        </p>
        {calculated ? <DataBadge kind="estimativa" /> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Meta diária" htmlFor="g-daily" hint="Palavras por dia de escrita">
          <Input id="g-daily" name="daily_words" type="number" min={0} value={v.daily_words} onChange={set("daily_words")} />
        </Field>
        <Field label="Meta semanal" htmlFor="g-weekly">
          <Input id="g-weekly" name="weekly_words" type="number" min={0} value={v.weekly_words} onChange={set("weekly_words")} />
        </Field>
        <Field label="Meta mensal" htmlFor="g-monthly">
          <Input id="g-monthly" name="monthly_words" type="number" min={0} value={v.monthly_words} onChange={set("monthly_words")} />
        </Field>
        <Field label="Palavras por capítulo" htmlFor="g-chapter" hint="Usado para comparar cada capítulo">
          <Input id="g-chapter" name="words_per_chapter" type="number" min={0} value={v.words_per_chapter} onChange={set("words_per_chapter")} />
        </Field>
        <Field label="Palavras por página" htmlFor="g-wpp" hint="Base da estimativa de páginas. 250 é comum para romance.">
          <Input id="g-wpp" name="words_per_page" type="number" min={50} max={1000} value={v.words_per_page} onChange={set("words_per_page")} />
        </Field>
      </div>

      <div>
        <Button type="submit">
          <Save size={16} /> Salvar metas
        </Button>
      </div>
    </form>
  );
}
