// Modelo "do evento ao capítulo": funções puras do módulo Eventos e Capítulos.
import type { StoryEventKind } from "./domain";
import type { NarrativeItem, StoryEvent, StoryEventLink, StoryThread } from "./types";

export type StoryData = {
  events: StoryEvent[];
  chapters: NarrativeItem[];
  threads: StoryThread[];
  links: StoryEventLink[];
  structure: string | null;
};

// ---------------------------------------------------------------------------
// Estruturas de apoio
// ---------------------------------------------------------------------------

export type Beat = { key: string; label: string; hint: string; from: number; to: number };
export type Structure = { key: string; label: string; description: string; beats: Beat[]; planOrder: string[] };

/**
 * Posições aproximadas (% do livro): três atos segundo K. M. Weiland, 15 batidas
 * segundo Jessica Brody. Dan Wells não define porcentagens para os sete pontos;
 * usamos as dos marcos equivalentes. planOrder é a ordem sugerida para decidir
 * os marcos: primeiro o destino, depois o ponto de partida e o meio.
 */
export const STRUCTURES: Structure[] = [
  {
    key: "tres_atos",
    label: "Três atos",
    description: "A mais usada em romances. Nove marcos, do gancho à resolução.",
    planOrder: ["climax", "resolucao", "gancho", "ponto_medio", "virada_1", "virada_2", "incidente", "pressao_1", "pressao_2"],
    beats: [
      { key: "gancho", label: "Gancho", hint: "Como a história começa e o que prende o leitor.", from: 0, to: 3 },
      { key: "incidente", label: "Incidente incitante", hint: "O acontecimento que tira o protagonista da vida normal.", from: 12, to: 12 },
      { key: "virada_1", label: "Primeira virada", hint: "O protagonista se compromete. Não dá mais para voltar.", from: 25, to: 25 },
      { key: "pressao_1", label: "Primeira pressão", hint: "O antagonista mostra a força que tem.", from: 37, to: 37 },
      { key: "ponto_medio", label: "Ponto médio", hint: "Uma revelação muda o rumo: ele para de reagir e passa a agir.", from: 50, to: 50 },
      { key: "pressao_2", label: "Segunda pressão", hint: "O cerco aperta e lembra o que está em jogo.", from: 62, to: 62 },
      { key: "virada_2", label: "Segunda virada", hint: "O momento mais baixo, que obriga a escolha final.", from: 75, to: 75 },
      { key: "climax", label: "Clímax", hint: "O confronto decisivo.", from: 88, to: 97 },
      { key: "resolucao", label: "Resolução", hint: "Como ficam o mundo e as pessoas depois de tudo.", from: 97, to: 100 },
    ],
  },
  {
    key: "sete_pontos",
    label: "Sete pontos",
    description: "Enxuta. Você define o fim, depois o começo oposto a ele, e liga os dois.",
    planOrder: ["resolucao", "gancho", "ponto_medio", "virada_1", "virada_2", "pressao_1", "pressao_2"],
    beats: [
      { key: "gancho", label: "Gancho", hint: "O ponto de partida, o oposto da resolução.", from: 0, to: 3 },
      { key: "virada_1", label: "Primeira virada", hint: "O chamado que põe a história em movimento.", from: 25, to: 25 },
      { key: "pressao_1", label: "Primeira pressão", hint: "Algo dá errado e força o protagonista a agir.", from: 37, to: 37 },
      { key: "ponto_medio", label: "Ponto médio", hint: "Ele passa da reação para a ação.", from: 50, to: 50 },
      { key: "pressao_2", label: "Segunda pressão", hint: "Tudo parece perdido.", from: 62, to: 62 },
      { key: "virada_2", label: "Segunda virada", hint: "Ele encontra a última peça para vencer.", from: 75, to: 75 },
      { key: "resolucao", label: "Resolução", hint: "O destino da história. Comece por aqui.", from: 88, to: 100 },
    ],
  },
  {
    key: "quinze_batidas",
    label: "15 batidas (Save the Cat)",
    description: "A mais detalhada. Boa para quem gosta de um roteiro passo a passo.",
    planOrder: [
      "climax", "resolucao", "gancho", "ponto_medio", "incidente", "virada_1", "virada_2", "ato_3",
      "preparacao", "tema", "debate", "trama_b", "promessa", "cerco", "noite_escura",
    ],
    beats: [
      { key: "gancho", label: "Imagem de abertura", hint: "Um retrato do protagonista antes da mudança.", from: 0, to: 1 },
      { key: "tema", label: "Tema apresentado", hint: "Alguém diz, sem ele entender, o que ele precisa aprender.", from: 5, to: 5 },
      { key: "preparacao", label: "Preparação", hint: "A vida dele, o que falta e o que precisa mudar.", from: 1, to: 10 },
      { key: "incidente", label: "Catalisador", hint: "O acontecimento que muda tudo.", from: 10, to: 10 },
      { key: "debate", label: "Debate", hint: "Ele hesita: devo ir?", from: 10, to: 20 },
      { key: "virada_1", label: "Entrada no ato 2", hint: "Ele decide e entra num mundo novo.", from: 20, to: 20 },
      { key: "trama_b", label: "Trama B", hint: "Chega a pessoa que o ajuda a entender o tema.", from: 22, to: 22 },
      { key: "promessa", label: "Promessa da premissa", hint: "O que o leitor veio buscar neste livro.", from: 20, to: 50 },
      { key: "ponto_medio", label: "Ponto médio", hint: "Uma falsa vitória ou falsa derrota. O risco aumenta.", from: 50, to: 50 },
      { key: "cerco", label: "O cerco se fecha", hint: "Pressões de fora e de dentro crescem.", from: 50, to: 75 },
      { key: "virada_2", label: "Tudo está perdido", hint: "O ponto mais baixo. Algo morre, de fato ou em símbolo.", from: 75, to: 75 },
      { key: "noite_escura", label: "Noite escura da alma", hint: "Ele encara a verdade antes de reagir.", from: 75, to: 80 },
      { key: "ato_3", label: "Entrada no ato 3", hint: "Ele entende o que precisa fazer.", from: 80, to: 80 },
      { key: "climax", label: "Final", hint: "Ele age como alguém transformado e enfrenta o conflito.", from: 80, to: 99 },
      { key: "resolucao", label: "Imagem final", hint: "O retrato do depois, espelho da abertura.", from: 99, to: 100 },
    ],
  },
];

export const getStructure = (key: string | null | undefined) => STRUCTURES.find((s) => s.key === key) ?? null;

/** Próximo marco sem evento, na ordem sugerida de decisão. */
export function nextBeat(structure: Structure | null, events: Pick<StoryEvent, "beat">[]) {
  if (!structure) return null;
  const used = new Set(events.map((e) => e.beat));
  const key = structure.planOrder.find((k) => !used.has(k));
  return structure.beats.find((b) => b.key === key) ?? null;
}

export const THREAD_COLORS = ["#1f6c78", "#cf9c31", "#b4433a", "#6b5b95", "#2f7d5b", "#c2703d", "#2c6c8a", "#8a4f7d"] as const;
export const THREAD_IDEAS = ["Trama principal", "Arco do protagonista", "Jornada de fé", "Antagonista", "Relacionamentos", "Mistério"] as const;

// ---------------------------------------------------------------------------
// Captura rápida: o jeito de anotar do autor, com "?" no que falta decidir
// ---------------------------------------------------------------------------

export type ParsedEvent = { title: string; kind: StoryEventKind; is_open: boolean };
export type ParsedChapter = { title: string; is_open: boolean; events: ParsedEvent[] };
export type ParsedOutline = { chapters: ParsedChapter[]; loose: ParsedEvent[] };

const MAX_TITLE = 300;
const cleanLine = (l: string) => l.replace(/^\s*(?:[-*•–—]+|\d+[.)])\s+/, "").trim();

/** Uma linha vira um evento. "?" sozinho é lacuna; "?" no fim ou "(?)" marca dúvida. */
export function parseEventLine(raw: string): ParsedEvent | null {
  let text = cleanLine(raw);
  if (!text) return null;
  let kind: StoryEventKind = "evento";
  const prefix = text.match(/^(info(?:rma[cç][aã]o)?|pista|desenvolv(?:er|imento))\s*:\s*/i);
  if (prefix) {
    kind = /^d/i.test(prefix[1]) ? "desenvolvimento" : "informacao";
    text = text.slice(prefix[0].length).trim() || "?";
  }
  if (/^[?\s]+$/.test(text)) return { title: "?", kind, is_open: true };
  const is_open = /\?\)?$/.test(text);
  const title = text.replace(/\s*\(\?+\)$/, "").slice(0, MAX_TITLE);
  return { title: title.charAt(0).toUpperCase() + title.slice(1), kind, is_open };
}

export const parseEventLines = (text: string) =>
  text.split(/\r?\n/).map(parseEventLine).filter((e): e is ParsedEvent => e != null);

const CHAPTER = /^(cap(?:[ií]tulo)?\.?\s*(?:\d+|[ivxlc]+|\?+)|pr[oó]logo|ep[ií]logo|interl[uú]dio)(?![\p{L}\d])\s*[:.\-–—)]*\s*(.*)$/iu;

/**
 * Lê um planejamento colado como texto. Linhas "Capítulo 3: título" abrem um
 * capítulo e as linhas seguintes viram eventos dele. Se o que vem depois do
 * número está separado por ";", cada parte é um evento.
 */
export function parseOutline(text: string): ParsedOutline {
  const out: ParsedOutline = { chapters: [], loose: [] };
  for (const raw of text.split(/\r?\n/)) {
    // Remove só o marcador de lista: "1. Capítulo 1" também é aceito
    const line = cleanLine(raw).replace(/^#+\s*/, "").replace(/\*\*/g, "").trim();
    if (!line) continue;
    const m = line.match(CHAPTER);
    if (m) {
      const label = m[1].replace(/\s*\?+$/, "").replace(/^cap(?:[ií]tulo)?\.?\s*/i, "Capítulo ").trim();
      const rest = m[2].trim();
      const chapter: ParsedChapter = { title: label, is_open: false, events: [] };
      if (/^\?+$/.test(rest)) chapter.is_open = true;
      else if (rest.includes(";")) chapter.events = parseEventLines(rest.split(";").join("\n"));
      else if (rest) {
        chapter.title = rest.replace(/\s*\(\?+\)$/, "").slice(0, MAX_TITLE);
        chapter.is_open = /\?\)?$/.test(rest);
      }
      out.chapters.push(chapter);
      continue;
    }
    const ev = parseEventLine(line);
    if (!ev) continue;
    const current = out.chapters.at(-1);
    if (current) current.events.push(ev);
    else out.loose.push(ev);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Ordem
// ---------------------------------------------------------------------------

const UNNUMBERED = /^(pr[oó]logo|ep[ií]logo|interl[uú]dio)(?![\p{L}])/iu;
const GENERIC = /^cap[ií]tulo\s+\d+$/i;

/** Número de cada capítulo para o leitor; prólogo, epílogo e interlúdio não contam. */
export function chapterNumbers(chapters: Pick<NarrativeItem, "title">[]) {
  let n = 0;
  return chapters.map((c) => (UNNUMBERED.test(c.title) ? null : ++n));
}

/** Capítulos ainda sem nome ("Capítulo 7") acompanham a posição quando a ordem muda. */
export function numberChapters<T extends Pick<NarrativeItem, "title">>(chapters: T[]): T[] {
  const numbers = chapterNumbers(chapters);
  return chapters.map((c, i) => (GENERIC.test(c.title) ? { ...c, title: `Capítulo ${numbers[i]}` } : c));
}

export const byStoryOrder = (a: StoryEvent, b: StoryEvent) => a.position - b.position;

export function chapterEvents(events: StoryEvent[], chapterId: string | null) {
  return events
    .filter((e) => e.chapter_id === chapterId)
    .sort((a, b) => (chapterId ? a.chapter_position - b.chapter_position || a.position - b.position : a.position - b.position));
}

/** Eventos já distribuídos, na ordem em que o leitor os encontra. */
export function readingOrder(events: StoryEvent[], chapters: Pick<NarrativeItem, "id">[]) {
  return chapters.flatMap((c) => chapterEvents(events, c.id));
}

/**
 * Posições cronológicas para `count` eventos novos num capítulo: logo depois do
 * que o leitor lê antes deles, para um acréscimo no começo não ir parar no fim.
 */
export function positionsForNew(events: StoryEvent[], chapters: Pick<NarrativeItem, "id">[], chapterId: string | null, count: number) {
  const sorted = events.map((e) => e.position).sort((a, b) => a - b);
  const last = sorted.at(-1) ?? 0;
  const append = Array.from({ length: count }, (_, i) => last + i + 1);
  if (!chapterId) return append;
  const idx = chapters.findIndex((c) => c.id === chapterId);
  if (idx < 0) return append;
  const before = readingOrder(events, chapters.slice(0, idx + 1)).at(-1);
  // Nada antes na leitura: entra no começo da história
  const base = before ? before.position : (sorted[0] ?? 1) - 1;
  const next = sorted.find((p) => p > base);
  if (next == null) return append;
  return Array.from({ length: count }, (_, i) => base + ((next - base) * (i + 1)) / (count + 1));
}

/**
 * Eventos contados fora da ordem cronológica (flashbacks e antecipações): o menor
 * conjunto que, se retirado, deixa a leitura em ordem. É uma escolha do autor, não um erro.
 */
export function outOfChronology(events: StoryEvent[], chapters: Pick<NarrativeItem, "id">[]) {
  const seq = readingOrder(events, chapters);
  const best: number[] = [];
  const prev: number[] = [];
  let end = -1;
  seq.forEach((e, i) => {
    best[i] = 1;
    prev[i] = -1;
    for (let j = 0; j < i; j++) {
      if (seq[j].position <= e.position && best[j] + 1 > best[i]) {
        best[i] = best[j] + 1;
        prev[i] = j;
      }
    }
    if (end < 0 || best[i] > best[end]) end = i;
  });
  const keep = new Set<number>();
  for (let i = end; i >= 0; i = prev[i]) keep.add(i);
  return new Set(seq.filter((_, i) => !keep.has(i)).map((e) => e.id));
}

/**
 * Linha do tempo refeita para seguir a leitura: os eventos com capítulo trocam de
 * lugar entre si e os que ainda não têm capítulo ficam onde estavam.
 */
export function alignToReading(events: StoryEvent[], chapters: Pick<NarrativeItem, "id">[]) {
  const reading = readingOrder(events, chapters).map((e) => e.id);
  const placed = new Set(reading);
  let i = 0;
  return [...events].sort(byStoryOrder).map((e) => (placed.has(e.id) ? reading[i++] : e.id));
}

/** A ligação "event precisa de requires" criaria um círculo? */
export function requirementCycle(links: StoryEventLink[], eventId: string, requires: string[]) {
  const map = new Map<string, string[]>();
  for (const l of links) if (l.event_id !== eventId) map.set(l.event_id, [...(map.get(l.event_id) ?? []), l.requires_id]);
  const stack = [...requires];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (id === eventId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(map.get(id) ?? []));
  }
  return false;
}

// ---------------------------------------------------------------------------
// Ligação com o manuscrito
// ---------------------------------------------------------------------------

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
const CH_PREFIX = /^cap(?:itulo)? (\d+|[ivxlc]+)(?: |$)/;

/** Liga cada capítulo planejado ao do manuscrito (índice), comparando títulos e números. */
export function matchManuscript(chapters: Pick<NarrativeItem, "id" | "title">[], manuscript: { title: string }[]) {
  const names = (title: string) => {
    const full = plain(title);
    return { full, short: full.replace(CH_PREFIX, ""), number: full.match(CH_PREFIX)?.[1] };
  };
  const pool = manuscript.map((m) => names(m.title));
  const used = new Set<number>();
  const out = new Map<string, number>();
  const pass = (same: (c: ReturnType<typeof names>, m: ReturnType<typeof names>) => boolean) => {
    for (const c of chapters) {
      const n = names(c.title);
      if (out.has(c.id) || !n.full) continue;
      const i = pool.findIndex((m, j) => !used.has(j) && same(n, m));
      if (i < 0) continue;
      used.add(i);
      out.set(c.id, i);
    }
  };
  pass((c, m) => c.full === m.full);
  pass((c, m) => c.short !== "" && c.short === m.short);
  // "Capítulo 2", ainda sem nome no plano ou no manuscrito
  pass((c, m) => c.number != null && c.number === m.number && (!c.short || !m.short));
  return out;
}

/** Palavras já escritas em cada capítulo planejado. */
export function writtenWords(chapters: Pick<NarrativeItem, "id" | "title">[], manuscript: { title: string; words: number }[]) {
  return new Map(Array.from(matchManuscript(chapters, manuscript), ([id, i]) => [id, manuscript[i].words]));
}

// ---------------------------------------------------------------------------
// Revisão do plano
// ---------------------------------------------------------------------------

export type ReviewItem = { label: string; detail?: string; eventId?: string; chapterId?: string };
export type ReviewIssue = { key: string; level: "atencao" | "sugestao"; title: string; why: string; items: ReviewItem[] };

export const chapterLabel = (chapters: Pick<NarrativeItem, "id" | "title">[], id: string | null) => {
  const i = chapters.findIndex((c) => c.id === id);
  if (i < 0) return "sem capítulo";
  const number = chapterNumbers(chapters)[i];
  return number == null || GENERIC.test(chapters[i].title) ? chapters[i].title : `${number}. ${chapters[i].title}`;
};

export const eventTitle = (e: Pick<StoryEvent, "title">) => (e.title === "?" ? "Algo a descobrir" : e.title);

export function reviewStory({ events, chapters, threads, links, structure: key }: StoryData) {
  const structure = getStructure(key);
  const issues: ReviewIssue[] = [];
  const add = (i: ReviewIssue) => i.items.length && issues.push(i);
  const byId = new Map(events.map((e) => [e.id, e]));
  const chIndex = new Map(chapters.map((c, i) => [c.id, i]));
  const reading = new Map(readingOrder(events, chapters).map((e, i) => [e.id, i]));
  const where = (e: StoryEvent) => chapterLabel(chapters, e.chapter_id);

  add({
    key: "ordem",
    level: "atencao",
    title: "Eventos que chegam antes do que precisam",
    why: "O leitor encontra o evento antes daquilo que o torna possível.",
    items: links.flatMap((l) => {
      const e = byId.get(l.event_id);
      const r = byId.get(l.requires_id);
      const ei = e && reading.get(e.id);
      if (!e || !r || ei == null) return [];
      const ri = reading.get(r.id);
      if (ri != null && ri < ei) return [];
      return [{ label: eventTitle(e), detail: `está em "${where(e)}", mas precisa de "${eventTitle(r)}" (${where(r)})`, eventId: e.id }];
    }),
  });

  add({
    key: "sem_capitulo",
    level: "atencao",
    title: "Eventos sem capítulo",
    why: "Você já sabe que acontecem, falta decidir onde o leitor vai encontrá-los.",
    items: chapters.length ? chapterEvents(events, null).map((e) => ({ label: eventTitle(e), eventId: e.id })) : [],
  });

  add({
    key: "capitulo_vazio",
    level: "atencao",
    title: "Capítulos sem conteúdo",
    why: "Todo capítulo precisa de um motivo para existir: um evento ou algo a desenvolver.",
    items: chapters
      // Os marcados com "?" já aparecem na lista de perguntas
      .filter((c) => !c.is_open && !c.content && !events.some((e) => e.chapter_id === c.id))
      .map((c) => ({ label: chapterLabel(chapters, c.id), chapterId: c.id })),
  });

  if (structure) {
    add({
      key: "marcos",
      level: "sugestao",
      title: "Marcos ainda sem evento",
      why: `Pontos da estrutura "${structure.label}" que você ainda não definiu.`,
      items: structure.beats.filter((b) => !events.some((e) => e.beat === b.key)).map((b) => ({ label: b.label, detail: b.hint })),
    });
    // Com poucos capítulos a porcentagem não diz nada
    if (chapters.length >= 8) {
      const slack = Math.max(10, 100 / chapters.length);
      add({
        key: "ritmo",
        level: "sugestao",
        title: "Marcos longe do lugar habitual",
        why: "É só uma referência de ritmo, calculada pela ordem dos capítulos. Se funciona na sua história, ignore.",
        items: events.flatMap((e) => {
          const beat = structure.beats.find((b) => b.key === e.beat);
          const i = e.chapter_id ? chIndex.get(e.chapter_id) : undefined;
          if (!beat || i == null) return [];
          const pct = ((i + 0.5) / chapters.length) * 100;
          if (pct >= beat.from - slack && pct <= beat.to + slack) return [];
          const usual = beat.from === beat.to ? `${beat.from}%` : `${beat.from}% a ${beat.to}%`;
          return [{ label: `${beat.label}: ${eventTitle(e)}`, detail: `está perto de ${Math.round(pct)}% do livro; o habitual é ${usual}`, eventId: e.id }];
        }),
      });
    }
  }

  const longGap = Math.max(4, Math.ceil(chapters.length / 3));
  add({
    key: "trama_some",
    level: "sugestao",
    title: "Tramas que somem por muito tempo",
    why: "O leitor pode esquecer uma trama que fica muitos capítulos sem aparecer.",
    items: threads.flatMap((t) => {
      const at = Array.from(new Set(events.filter((e) => e.thread_id === t.id && e.chapter_id).map((e) => chIndex.get(e.chapter_id!))))
        .filter((i): i is number => i != null)
        .sort((a, b) => a - b);
      return at.flatMap((v, i) => {
        const gap = i ? v - at[i - 1] - 1 : 0;
        return gap >= longGap ? [{ label: t.name, detail: `some por ${gap} capítulos, entre "${chapterLabel(chapters, chapters[at[i - 1]].id)}" e "${chapterLabel(chapters, chapters[v].id)}"` }] : [];
      });
    }),
  });

  const required = new Set(links.map((l) => l.requires_id));
  const requiring = new Set(links.map((l) => l.event_id));
  add({
    key: "info_solta",
    level: "sugestao",
    title: "Informações que ainda não levam a nada",
    why: "Uma informação plantada cria uma promessa. Ligue-a ao evento em que ela faz diferença.",
    items: events
      // Se ela depende de pistas anteriores, já é a revelação
      .filter((e) => e.kind === "informacao" && !required.has(e.id) && !requiring.has(e.id))
      .map((e) => ({ label: eventTitle(e), detail: where(e), eventId: e.id })),
  });

  const questions: ReviewItem[] = [
    ...chapters.filter((c) => c.is_open).map((c) => ({ label: chapterLabel(chapters, c.id), detail: c.open_question ?? undefined, chapterId: c.id })),
    ...[...events].sort(byStoryOrder).filter((e) => e.is_open).map((e) => ({ label: eventTitle(e), detail: e.open_question ?? where(e), eventId: e.id })),
  ];

  return {
    issues,
    questions,
    stats: {
      events: events.length,
      placed: reading.size,
      chapters: chapters.length,
      chaptersReady: chapters.filter((c) => !c.is_open && (c.content || events.some((e) => e.chapter_id === c.id))).length,
      beats: structure ? structure.beats.length : null,
      beatsDone: structure ? structure.beats.filter((b) => events.some((e) => e.beat === b.key)).length : null,
    },
  };
}
