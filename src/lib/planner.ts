import { wordsPerPage } from "./trim-sizes";
import { addDays, diffDays, durationInclusive, maxISO, todayISO } from "./dates";
import type { ActivityStatus, Priority, ProjectStage } from "./domain";
import type { Activity, ActivityDependency, Project } from "./types";

// ---------------------------------------------------------------------------
// Situação das atividades
// ---------------------------------------------------------------------------

/** Atividade atrasada: passou do prazo sem ser concluída ou cancelada, ou marcada como atrasada. */
export function isLate(a: Pick<Activity, "status" | "end_date">, today = todayISO()) {
  if (a.status === "atrasada") return true;
  if (a.status === "concluida" || a.status === "cancelada") return false;
  return a.end_date != null && a.end_date < today;
}

/** Status exibido: o registrado pelo autor, ou "atrasada" quando o prazo passou. */
export function effectiveStatus(a: Pick<Activity, "status" | "end_date">, today = todayISO()): ActivityStatus {
  return isLate(a, today) ? "atrasada" : a.status;
}

// ---------------------------------------------------------------------------
// Recalcular datas a partir das dependências
// ---------------------------------------------------------------------------

export type DateChange = { id: string; name: string; from: { start: string | null; end: string | null }; to: { start: string; end: string } };

type Sched = Pick<Activity, "id" | "name" | "start_date" | "end_date" | "duration_days" | "status">;

/**
 * Propaga as dependências e devolve só as atividades cujas datas precisam mudar.
 * - Sequencial: a sucessora começa no dia seguinte ao fim da predecessora.
 * - Paralela: a sucessora não começa antes do início da predecessora.
 * A duração de cada atividade é preservada. Atividades concluídas ou canceladas não são movidas.
 * Só empurra datas para frente: nunca antecipa o que o autor programou para depois.
 */
export function recalculateDates(activities: Sched[], deps: Pick<ActivityDependency, "activity_id" | "predecessor_id" | "kind">[]) {
  const byId = new Map(activities.map((a) => [a.id, { ...a }]));
  const preds = new Map<string, typeof deps>();
  for (const d of deps) {
    if (!byId.has(d.activity_id) || !byId.has(d.predecessor_id)) continue;
    preds.set(d.activity_id, [...(preds.get(d.activity_id) ?? []), d]);
  }

  const order = topoSort(activities.map((a) => a.id), deps);
  if (!order) return { changes: [] as DateChange[], cycle: true };

  const changes: DateChange[] = [];
  for (const id of order) {
    const a = byId.get(id)!;
    const ps = preds.get(id) ?? [];
    if (!ps.length || a.status === "concluida" || a.status === "cancelada") continue;

    let earliest: string | undefined;
    for (const d of ps) {
      const p = byId.get(d.predecessor_id)!;
      const bound = d.kind === "sequencial" ? (p.end_date ? addDays(p.end_date, 1) : undefined) : (p.start_date ?? undefined);
      earliest = maxISO(earliest, bound);
    }
    if (!earliest) continue;

    const duration =
      a.start_date && a.end_date ? durationInclusive(a.start_date, a.end_date) : Math.max(1, a.duration_days ?? 1);
    if (!a.start_date || a.start_date < earliest) {
      const start = earliest;
      const end = addDays(start, duration - 1);
      changes.push({ id, name: a.name, from: { start: a.start_date, end: a.end_date }, to: { start, end } });
      a.start_date = start;
      a.end_date = end;
    }
  }
  return { changes, cycle: false };
}

/** Ordenação topológica (Kahn). Retorna null quando há ciclo. */
export function topoSort(ids: string[], deps: Pick<ActivityDependency, "activity_id" | "predecessor_id">[]) {
  const set = new Set(ids);
  const indeg = new Map(ids.map((id) => [id, 0]));
  const out = new Map<string, string[]>();
  for (const d of deps) {
    if (!set.has(d.activity_id) || !set.has(d.predecessor_id)) continue;
    indeg.set(d.activity_id, (indeg.get(d.activity_id) ?? 0) + 1);
    out.set(d.predecessor_id, [...(out.get(d.predecessor_id) ?? []), d.activity_id]);
  }
  const queue = ids.filter((id) => indeg.get(id) === 0);
  const result: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    result.push(id);
    for (const n of out.get(id) ?? []) {
      indeg.set(n, indeg.get(n)! - 1);
      if (indeg.get(n) === 0) queue.push(n);
    }
  }
  return result.length === ids.length ? result : null;
}

/** Verdadeiro se adicionar predecessor -> atividade criaria um ciclo. */
export function wouldCreateCycle(
  activityId: string,
  predecessorId: string,
  deps: Pick<ActivityDependency, "activity_id" | "predecessor_id">[],
) {
  if (activityId === predecessorId) return true;
  // Existe caminho de activityId até predecessorId?
  const out = new Map<string, string[]>();
  for (const d of deps) out.set(d.predecessor_id, [...(out.get(d.predecessor_id) ?? []), d.activity_id]);
  const stack = [activityId];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === predecessorId) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    stack.push(...(out.get(cur) ?? []));
  }
  return false;
}

// ---------------------------------------------------------------------------
// Planejamento inicial assistido (regras transparentes, não IA)
// ---------------------------------------------------------------------------

export type PlanDraftActivity = {
  key: string;
  name: string;
  description: string;
  phase: string;
  start_date: string;
  end_date: string;
  priority: Priority;
  depends_on: { key: string; kind: "sequencial" | "paralela" }[];
  word_target?: number;
  cost_planned?: number;
  resources_needed?: string;
  include: boolean;
};

export type PlanDraft = {
  phases: string[];
  activities: PlanDraftActivity[];
  assumptions: string[];
  warnings: string[];
  projected_end: string;
};

/** Produtividade de referência usada para estimar a escrita (palavras por hora de dedicação). */
export const WORDS_PER_HOUR = 400;

const STAGE_ORDER: ProjectStage[] = ["concepcao", "design", "planejamento_narrativo", "escrita", "revisao", "concluido"];

type Blueprint = {
  key: string;
  name: string;
  description: string;
  phase: string;
  stage: ProjectStage;
  days: number | ((ctx: Ctx) => number);
  after?: { key: string; kind: "sequencial" | "paralela" }[];
  priority?: Priority;
  word_target?: (ctx: Ctx) => number;
  cost?: (ctx: Ctx) => number | undefined;
  resources?: string;
};

type Ctx = { words: number; weeklyHours: number; writingDays: number; budget: number | null };

const BLUEPRINTS: Blueprint[] = [
  { key: "ideia", name: "Registrar a ideia e a premissa", description: "Escrever a premissa em uma ou duas frases e o conflito central.", phase: "Concepção do livro", stage: "concepcao", days: 5, priority: "alta" },
  { key: "pesquisa", name: "Pesquisa e referências", description: "Ler livros comparáveis, reunir referências e anotações de pesquisa.", phase: "Concepção do livro", stage: "concepcao", days: 10, after: [{ key: "ideia", kind: "paralela" }] },
  { key: "briefing", name: "Completar o briefing do produto", description: "Gênero, público, extensão, tom e proposta narrativa na Identidade do Projeto.", phase: "Design de produto", stage: "design", days: 5, after: [{ key: "ideia", kind: "sequencial" }], priority: "alta" },
  { key: "moodboard", name: "Montar o moodboard", description: "Imagens, paleta e descrições visuais do universo do livro.", phase: "Design de produto", stage: "design", days: 5, after: [{ key: "briefing", kind: "paralela" }] },
  { key: "personagens", name: "Fichas de personagens", description: "Protagonista, antagonista e secundários: desejo, ferida, arco.", phase: "Planejamento narrativo", stage: "planejamento_narrativo", days: 7, after: [{ key: "briefing", kind: "sequencial" }] },
  { key: "universo", name: "Universo e locais", description: "Regras do mundo, locais principais e elementos simbólicos.", phase: "Planejamento narrativo", stage: "planejamento_narrativo", days: 7, after: [{ key: "personagens", kind: "paralela" }] },
  { key: "escaleta", name: "Estrutura e escaleta de capítulos", description: "Estrutura em atos e lista de capítulos com o objetivo de cada um.", phase: "Planejamento narrativo", stage: "planejamento_narrativo", days: 10, after: [{ key: "personagens", kind: "sequencial" }], priority: "alta" },
  {
    key: "escrita",
    name: "Escrever a primeira versão do manuscrito",
    description: "Meta de palavras acompanhada automaticamente pelo módulo Manuscrito.",
    phase: "Desenvolvimento do manuscrito",
    stage: "escrita",
    days: (c) => c.writingDays,
    after: [{ key: "escaleta", kind: "sequencial" }],
    priority: "urgente",
    word_target: (c) => c.words,
  },
  { key: "releitura", name: "Releitura e revisão do autor", description: "Ler o manuscrito inteiro e corrigir furos, ritmo e consistência.", phase: "Revisão e ajustes", stage: "revisao", days: (c) => Math.max(14, Math.round(c.words / 2500)), after: [{ key: "escrita", kind: "sequencial" }], priority: "alta" },
  {
    key: "leitura_critica",
    name: "Leitura crítica",
    description: "Enviar para leitores críticos ou beta readers e reunir o retorno.",
    phase: "Revisão e ajustes",
    stage: "revisao",
    days: 21,
    after: [{ key: "releitura", kind: "sequencial" }],
    cost: (c) => (c.budget ? Math.round(c.budget * 0.35) : undefined),
    resources: "Leitor crítico",
  },
  { key: "ajustes", name: "Ajustes finais da primeira versão", description: "Incorporar o retorno da leitura crítica.", phase: "Revisão e ajustes", stage: "revisao", days: 14, after: [{ key: "leitura_critica", kind: "sequencial" }] },
];

export function suggestPlan(
  p: Pick<Project, "est_words" | "est_pages" | "est_chars" | "weekly_hours" | "target_date" | "current_stage" | "budget_total" | "genre" | "subgenre"> & { trim_size?: string | null },
  opts: { startDate?: string; currentWords?: number } = {},
): PlanDraft {
  const start = opts.startDate ?? todayISO();
  const assumptions: string[] = [];
  const warnings: string[] = [];

  let words = p.est_words ?? (p.est_pages ? p.est_pages * wordsPerPage(p.trim_size) : p.est_chars ? Math.round(p.est_chars / 5.8) : 0);
  if (!words) {
    words = 60000;
    assumptions.push("Extensão não informada: considerei 60 mil palavras, média de romances de ficção.");
  }
  const remainingWords = Math.max(0, words - (opts.currentWords ?? 0));
  const weeklyHours = p.weekly_hours && p.weekly_hours > 0 ? p.weekly_hours : 5;
  if (!p.weekly_hours) assumptions.push("Disponibilidade não informada: considerei 5 horas por semana.");

  // 70% do tempo para escrever; o resto vai para planejamento e revisão do dia a dia
  const wordsPerWeek = Math.max(500, Math.round(weeklyHours * 0.7 * WORDS_PER_HOUR));
  const writingDays = Math.max(14, Math.ceil((remainingWords / wordsPerWeek) * 7));
  assumptions.push(
    `Ritmo de referência: ${WORDS_PER_HOUR} palavras por hora, com 70% das horas semanais dedicadas à escrita (cerca de ${wordsPerWeek.toLocaleString("pt-BR")} palavras por semana).`,
  );

  const ctx: Ctx = { words: remainingWords || words, weeklyHours, writingDays, budget: p.budget_total ?? null };
  const stageIdx = STAGE_ORDER.indexOf(p.current_stage);
  const included = BLUEPRINTS.filter((b) => STAGE_ORDER.indexOf(b.stage) >= stageIdx || b.stage === p.current_stage);
  if (stageIdx > 0) assumptions.push("Etapas anteriores ao estágio atual do livro ficaram de fora da sugestão.");

  const includedKeys = new Set(included.map((b) => b.key));
  const dated = new Map<string, { start: string; end: string }>();
  const activities: PlanDraftActivity[] = [];

  for (const b of included) {
    const deps = (b.after ?? []).filter((d) => includedKeys.has(d.key));
    let s = start;
    for (const d of deps) {
      const p0 = dated.get(d.key)!;
      s = maxISO(s, d.kind === "sequencial" ? addDays(p0.end, 1) : p0.start)!;
    }
    const days = typeof b.days === "function" ? b.days(ctx) : b.days;
    const e = addDays(s, days - 1);
    dated.set(b.key, { start: s, end: e });
    activities.push({
      key: b.key,
      name: b.name,
      description: b.description,
      phase: b.phase,
      start_date: s,
      end_date: e,
      priority: b.priority ?? "media",
      depends_on: deps,
      word_target: b.word_target?.(ctx),
      cost_planned: b.cost?.(ctx),
      resources_needed: b.resources,
      include: true,
    });
  }

  const projected_end = activities.reduce((m, a) => (a.end_date > m ? a.end_date : m), start);
  const writing = activities.find((a) => a.key === "escrita");
  if (p.target_date) {
    const firstDraftEnd = activities.find((a) => a.key === "ajustes")?.end_date ?? writing?.end_date ?? projected_end;
    const gap = diffDays(p.target_date, firstDraftEnd);
    if (gap > 0) {
      const neededPerWeek = writing
        ? Math.ceil(remainingWords / Math.max(1, (diffDays(writing.start_date, p.target_date) - (diffDays(writing.end_date, firstDraftEnd))) / 7))
        : null;
      warnings.push(
        `Com esse ritmo, a primeira versão fica pronta ${gap} dias depois do prazo desejado.` +
          (neededPerWeek && neededPerWeek > 0
            ? ` Para cumprir o prazo, seriam necessárias cerca de ${neededPerWeek.toLocaleString("pt-BR")} palavras por semana, ou um prazo maior.`
            : " Considere ampliar o prazo ou a disponibilidade semanal."),
      );
    }
  } else {
    assumptions.push("Sem prazo desejado: as datas seguem apenas o ritmo de referência.");
  }

  const phases = Array.from(new Set(activities.map((a) => a.phase)));
  return { phases, activities, assumptions, warnings, projected_end };
}

// ---------------------------------------------------------------------------
// Modelos de planejamento: datas relativas ao início
// ---------------------------------------------------------------------------

export type TemplateData = {
  phases: string[];
  activities: {
    ref: string;
    name: string;
    description: string | null;
    phase: string | null;
    offset_days: number;
    duration_days: number;
    priority: Priority;
    resources_needed: string | null;
    cost_planned: number | null;
    word_target: number | null;
    depends_on: { ref: string; kind: "sequencial" | "paralela" }[];
  }[];
};

export function buildTemplate(
  phases: { id: string; name: string }[],
  activities: Activity[],
  deps: ActivityDependency[],
): TemplateData {
  const dated = activities.filter((a) => a.start_date);
  const origin = dated.reduce<string | null>((m, a) => (!m || a.start_date! < m ? a.start_date! : m), null) ?? todayISO();
  const phaseName = new Map(phases.map((p) => [p.id, p.name]));
  return {
    phases: phases.map((p) => p.name),
    activities: activities.map((a) => ({
      ref: a.id,
      name: a.name,
      description: a.description,
      phase: a.phase_id ? (phaseName.get(a.phase_id) ?? null) : null,
      offset_days: a.start_date ? diffDays(origin, a.start_date) : 0,
      duration_days: a.start_date && a.end_date ? durationInclusive(a.start_date, a.end_date) : Math.max(1, a.duration_days ?? 1),
      priority: a.priority,
      resources_needed: a.resources_needed,
      cost_planned: a.cost_planned,
      word_target: a.word_target,
      depends_on: deps.filter((d) => d.activity_id === a.id).map((d) => ({ ref: d.predecessor_id, kind: d.kind })),
    })),
  };
}
