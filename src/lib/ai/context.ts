import "server-only";
import { describeAudience } from "@/lib/audiences";
import { getManuscriptData } from "@/lib/data/manuscript";
import { getPlannerData } from "@/lib/data/planner";
import { getProject } from "@/lib/data/projects";
import { getStoryData } from "@/lib/data/story";
import { todayISO } from "@/lib/dates";
import { ACTIVITY_STATUS, PROJECT_STAGES } from "@/lib/domain";
import { analyzeProgress } from "@/lib/manuscript/progress";
import { effectiveStatus } from "@/lib/planner";
import { chapterLabel, eventTitle } from "@/lib/story";

/** Resumo do livro em texto, com a origem de cada número, para o assistente. */
export async function buildProjectContext(projectId: string) {
  const [p, plan, ms, story] = await Promise.all([getProject(projectId), getPlannerData(projectId), getManuscriptData(projectId), getStoryData(projectId)]);
  const today = todayISO();
  const a = analyzeProgress(ms.points, ms.goals, ms.writingActivity, today);
  const line = (label: string, v: unknown) => (v == null || v === "" ? null : `- ${label}: ${v}`);

  const briefing = [
    line("Título", p.title),
    line("Subtítulo", p.subtitle),
    line("Série", p.series),
    line("Gênero literário", p.genre),
    line("Subgênero", p.subgenre),
    line("Classificação bibliográfica", p.bibliographic_class),
    ...(p.audiences?.length
      ? p.audiences.map((a, i) => line(`Público ${i + 1}`, describeAudience(a)))
      : [line("Público-alvo", p.target_audience), line("Faixa etária", p.age_range)]),
    line("Formato pretendido", p.intended_format),
    line("Extensão estimada (palavras)", p.est_words),
    line("Premissa", p.premise),
    line("Sinopse", p.synopsis),
    line("Tema central", p.central_theme),
    line("Mensagem", p.core_message),
    line("Experiência do leitor", p.reader_experience),
    line("Voz e tom", p.voice_tone),
    line("Atmosfera", p.atmosphere),
    line("Etapa atual", PROJECT_STAGES[p.current_stage]),
    line("Prazo desejado", p.target_date),
    line("Horas por semana", p.weekly_hours),
    line("Orçamento total (R$)", p.budget_total),
  ].filter(Boolean);

  const phaseName = new Map(plan.phases.map((f) => [f.id, f.name]));
  const acts = plan.activities
    .filter((x) => x.status !== "cancelada")
    .slice(0, 60)
    .map((x) => {
      const st = effectiveStatus(x, today);
      return `- ${x.name} [${phaseName.get(x.phase_id ?? "") ?? "sem fase"}] ${x.start_date ?? "?"} a ${x.end_date ?? "?"}, ${ACTIVITY_STATUS[st]}, ${x.percent_complete}%`;
    });
  const planned = plan.budget.reduce((s, b) => s + b.planned, 0);
  const spent = plan.budget.reduce((s, b) => s + b.actual, 0);

  const manuscript = ms.latest
    ? [
        `- Versão atual: ${ms.latest.version_number}, ${ms.latest.word_count} palavras, ${ms.latest.chapter_count ?? 0} capítulos (dado real)`,
        line("Meta total de palavras", a.target),
        line("Prazo da primeira versão", a.deadline),
        line("Progresso", a.percent != null ? `${Math.round(a.percent * 100)}%` : null),
        line("Palavras esperadas hoje pelo plano (estimativa)", a.expectedToday),
        line("Ritmo real por semana (estimativa)", a.realPacePerWeek),
        line("Ritmo necessário por semana (estimativa)", a.neededPacePerWeek),
        line("Conclusão provável (estimativa)", a.projectedEnd),
        line("Escrito nesta semana", a.thisWeek),
      ].filter(Boolean)
    : ["- Nenhuma versão do manuscrito foi enviada ainda."];

  const narrative = ms.narrative.slice(0, 40).map((n) => `- (${n.kind}) ${n.title}${n.status !== "aberto" ? ` [${n.status}]` : ""}`);

  const events = story.events
    .slice(0, 80)
    .map((e) => `- ${eventTitle(e)} [${chapterLabel(story.chapters, e.chapter_id)}]${e.is_open ? ` (em aberto${e.open_question ? `: ${e.open_question}` : ""})` : ""}`);

  return [
    `Data de hoje: ${today}`,
    "## Briefing e identidade",
    ...briefing,
    "## Planejamento",
    plan.phases.length ? `Fases: ${plan.phases.map((f) => f.name).join(", ")}` : "Ainda não há planejamento.",
    ...acts,
    plan.budget.length ? `Orçamento: planejado R$ ${planned.toFixed(2)}, realizado R$ ${spent.toFixed(2)}` : "",
    "## Manuscrito",
    ...manuscript,
    narrative.length ? "## Organização narrativa" : "",
    ...narrative,
    events.length ? "## Eventos da história, em ordem cronológica" : "",
    ...events,
  ]
    .filter(Boolean)
    .join("\n");
}
