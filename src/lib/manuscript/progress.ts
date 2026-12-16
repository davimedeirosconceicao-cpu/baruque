import { addDays, diffDays, todayISO } from "../dates";

export type VersionPoint = { date: string; words: number }; // date = YYYY-MM-DD
export type GoalsInput = {
  total_words: number | null;
  daily_words: number | null;
  weekly_words: number | null;
  monthly_words: number | null;
  start_date: string | null;
  deadline: string | null;
};
export type WritingActivity = { id: string; name: string; start_date: string | null; end_date: string | null; word_target: number | null };

export type Recommendation = {
  id: string;
  title: string;
  rationale: string;
  action?:
    | { type: "set_weekly_goal"; value: number; daily: number; monthly: number }
    | { type: "extend_deadline"; date: string }
    | { type: "sync_activity_end"; activityId: string; date: string }
    | { type: "create_writing_activity"; start: string; end: string; words: number };
};

export type ProgressAnalysis = {
  current: number;
  target: number | null;
  percent: number | null;
  remaining: number | null;
  start: string | null;
  deadline: string | null;
  expectedToday: number | null;
  expectedPercent: number | null;
  realPacePerWeek: number | null;
  neededPacePerWeek: number | null;
  plannedPacePerWeek: number | null;
  projectedEnd: string | null;
  deviationDays: number | null;
  status: "sem_meta" | "sem_dados" | "concluido" | "adiantado" | "no_ritmo" | "atrasado";
  thisWeek: number;
  today: number;
  thisMonth: number;
  recommendations: Recommendation[];
};

/** Palavras no fim de um dia, segundo a última versão enviada até aquele dia. */
export function wordsAt(points: VersionPoint[], date: string) {
  let w = 0;
  for (const p of points) if (p.date <= date) w = p.words;
  return w;
}

export function analyzeProgress(
  points: VersionPoint[],
  goals: GoalsInput | null,
  activity: WritingActivity | null,
  today = todayISO(),
): ProgressAnalysis {
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const current = sorted.at(-1)?.words ?? 0;
  const target = goals?.total_words ?? activity?.word_target ?? null;
  const start = goals?.start_date ?? activity?.start_date ?? sorted[0]?.date ?? null;
  const deadline = goals?.deadline ?? activity?.end_date ?? null;

  const percent = target ? Math.min(1, current / target) : null;
  const remaining = target != null ? Math.max(0, target - current) : null;

  let expectedToday: number | null = null;
  let plannedPacePerWeek: number | null = null;
  if (target && start && deadline && deadline > start) {
    const total = diffDays(start, deadline);
    const elapsed = Math.min(total, Math.max(0, diffDays(start, today)));
    expectedToday = Math.round((target * elapsed) / total);
    plannedPacePerWeek = Math.round((target / total) * 7);
  }

  // Ritmo real: palavras ganhas nos últimos 28 dias (ou desde o primeiro registro)
  let realPacePerWeek: number | null = null;
  if (sorted.length >= 2 || (sorted.length === 1 && start && start < sorted[0].date)) {
    const windowStart = addDays(today, -28);
    const from = sorted[0].date > windowStart ? (sorted.length >= 2 ? sorted[0].date : start!) : windowStart;
    const baseWords = sorted.length >= 2 || from !== start ? wordsAt(sorted, from) : 0;
    const days = Math.max(1, diffDays(from, today));
    realPacePerWeek = Math.max(0, Math.round(((current - baseWords) / days) * 7));
  }

  const weeksLeft = deadline ? Math.max(1 / 7, diffDays(today, deadline) / 7) : null;
  const neededPacePerWeek = remaining != null && weeksLeft != null ? Math.ceil(remaining / weeksLeft) : null;
  const projectedEnd =
    remaining === 0 ? today : remaining != null && realPacePerWeek && realPacePerWeek > 0 ? addDays(today, Math.ceil((remaining / realPacePerWeek) * 7)) : null;
  const deviationDays = projectedEnd && deadline ? diffDays(deadline, projectedEnd) : null;

  let status: ProgressAnalysis["status"] = "sem_dados";
  if (!target) status = "sem_meta";
  else if (remaining === 0) status = "concluido";
  else if (!sorted.length) status = "sem_dados";
  else if (expectedToday != null) {
    const gap = current - expectedToday;
    const tolerance = Math.max(500, target * 0.03);
    status = gap > tolerance ? "adiantado" : gap < -tolerance ? "atrasado" : "no_ritmo";
  } else if (deviationDays != null) status = deviationDays > 7 ? "atrasado" : "no_ritmo";

  const weekStart = addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7));
  const monthStart = `${today.slice(0, 8)}01`;
  const thisWeek = current - wordsAt(sorted, addDays(weekStart, -1));
  const todayWords = current - wordsAt(sorted, addDays(today, -1));
  const thisMonth = current - wordsAt(sorted, addDays(monthStart, -1));

  const recommendations: Recommendation[] = [];
  if (target && !activity) {
    const s = start ?? today;
    const e = deadline ?? addDays(s, 180);
    recommendations.push({
      id: "criar-atividade",
      title: "Ligar a meta de palavras ao planejamento",
      rationale: `Não há atividade de escrita com meta de palavras no planejador. Criar "Escrever a primeira versão" com ${target.toLocaleString("pt-BR")} palavras faz o cronograma acompanhar o manuscrito.`,
      action: { type: "create_writing_activity", start: s, end: e, words: target },
    });
  }
  if (status === "atrasado" && neededPacePerWeek && remaining) {
    recommendations.push({
      id: "ajustar-meta-semanal",
      title: `Subir a meta semanal para ${neededPacePerWeek.toLocaleString("pt-BR")} palavras`,
      rationale: `No ritmo atual${realPacePerWeek != null ? ` (${realPacePerWeek.toLocaleString("pt-BR")} palavras por semana)` : ""} o prazo não é cumprido. Esse é o ritmo necessário daqui até ${deadline!.split("-").reverse().join("/")}.`,
      action: { type: "set_weekly_goal", value: neededPacePerWeek, daily: Math.ceil(neededPacePerWeek / 6), monthly: Math.ceil((neededPacePerWeek * 52) / 12) },
    });
    if (projectedEnd && deviationDays && deviationDays > 0) {
      recommendations.push({
        id: "estender-prazo",
        title: `Mover o prazo para ${projectedEnd.split("-").reverse().join("/")}`,
        rationale: `Mantendo o ritmo real, a primeira versão termina ${deviationDays} dias depois do prazo atual.`,
        action: { type: "extend_deadline", date: projectedEnd },
      });
    }
  }
  if (activity?.end_date && projectedEnd && remaining && Math.abs(diffDays(activity.end_date, projectedEnd)) > 14) {
    recommendations.push({
      id: "sincronizar-atividade",
      title: `Ajustar a conclusão de "${activity.name}"`,
      rationale: `A atividade termina em ${activity.end_date.split("-").reverse().join("/")}, mas a projeção pelo ritmo real é ${projectedEnd.split("-").reverse().join("/")}.`,
      action: { type: "sync_activity_end", activityId: activity.id, date: projectedEnd },
    });
  }
  if (!sorted.length) {
    recommendations.push({
      id: "enviar-manuscrito",
      title: "Enviar a primeira versão do manuscrito",
      rationale: "Com o arquivo, a Baruque mede palavras, capítulos e ritmo de escrita automaticamente.",
    });
  }

  return {
    current,
    target,
    percent,
    remaining,
    start,
    deadline,
    expectedToday,
    expectedPercent: target && expectedToday != null ? expectedToday / target : null,
    realPacePerWeek,
    neededPacePerWeek,
    plannedPacePerWeek,
    projectedEnd,
    deviationDays,
    status,
    thisWeek,
    today: todayWords,
    thisMonth,
    recommendations,
  };
}
