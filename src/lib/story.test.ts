import { describe, expect, it } from "vitest";
import {
  alignToReading, chapterLabel, matchManuscript, nextBeat, getStructure, numberChapters, outOfChronology, parseEventLine, parseOutline, positionsForNew, requirementCycle, reviewStory, STRUCTURES, writtenWords,
  type StoryData,
} from "./story";
import type { NarrativeItem, StoryEvent } from "./types";

const ev = (id: string, p: Partial<StoryEvent> = {}): StoryEvent => ({
  id, project_id: "p", title: id, description: null, kind: "evento", is_open: false, open_question: null, thread_id: null,
  beat: null, story_time: null, position: 0, chapter_id: null, chapter_position: 0, ...p,
});
const ch = (id: string, p: Partial<NarrativeItem> = {}): NarrativeItem => ({
  id, project_id: "p", kind: "capitulo", parent_id: null, title: id, content: "x", status: "aberto", position: 0,
  is_open: false, open_question: null, pov: null, change_note: null, ...p,
});
const data = (p: Partial<StoryData>): StoryData => ({ events: [], chapters: [], threads: [], links: [], structure: null, ...p });
const chapters = (n: number) => Array.from({ length: n }, (_, i) => ch(`c${i + 1}`));

describe("captura rápida", () => {
  it("entende a interrogação do autor", () => {
    expect(parseEventLine("?")).toEqual({ title: "?", kind: "evento", is_open: true });
    expect(parseEventLine("- Quem traiu o rei?")).toMatchObject({ title: "Quem traiu o rei?", is_open: true });
    expect(parseEventLine("Elias foge (?)")).toMatchObject({ title: "Elias foge", is_open: true });
    expect(parseEventLine("Elias foge")).toMatchObject({ is_open: false });
    expect(parseEventLine("   ")).toBeNull();
  });
  it("reconhece informação e desenvolvimento pelo prefixo", () => {
    expect(parseEventLine("Info: o anel é falso")).toMatchObject({ kind: "informacao", title: "O anel é falso" });
    expect(parseEventLine("Desenvolver: amizade dos irmãos")).toMatchObject({ kind: "desenvolvimento" });
  });
});

describe("parseOutline", () => {
  it("separa capítulos, eventos e eventos soltos", () => {
    const r = parseOutline("A queda do templo\n\nPrólogo\n- Sonho\nCapítulo 1: O chamado\n- Carta chega\n- ?\nCap. 2 - ?\nCap 3: Fuga; Encontro com Ana?\nCapitão morre");
    expect(r.loose.map((e) => e.title)).toEqual(["A queda do templo"]);
    expect(r.chapters.map((c) => c.title)).toEqual(["Prólogo", "O chamado", "Capítulo 2", "Capítulo 3"]);
    expect(r.chapters[1].events.map((e) => e.is_open)).toEqual([false, true]);
    expect(r.chapters[2].is_open).toBe(true);
    expect(r.chapters[3].events.map((e) => e.title)).toEqual(["Fuga", "Encontro com Ana?", "Capitão morre"]);
  });
});

describe("ordem", () => {
  it("aponta só o flashback", () => {
    const c = chapters(4);
    const events = [
      ev("a", { position: 2, chapter_id: "c1" }), ev("b", { position: 3, chapter_id: "c2" }),
      ev("flash", { position: 1, chapter_id: "c3" }), ev("d", { position: 4, chapter_id: "c4" }),
    ];
    expect([...outOfChronology(events, c)]).toEqual(["flash"]);
  });
  it("encaixa um evento novo do começo sem bagunçar a cronologia", () => {
    const c = chapters(3);
    const events = [ev("a", { position: 1, chapter_id: "c1" }), ev("b", { position: 2, chapter_id: "c3" })];
    const [p, q] = positionsForNew(events, c, "c2", 2);
    expect(p).toBeGreaterThan(1);
    expect(q).toBeGreaterThan(p);
    expect(q).toBeLessThan(2);
    expect(positionsForNew(events, c, null, 1)).toEqual([3]);
    expect(positionsForNew([ev("b", { position: 2, chapter_id: "c3" })], c, "c1", 1)[0]).toBeLessThan(2);
    expect(positionsForNew([], c, "c1", 2)).toEqual([1, 2]);
  });
  it("detecta círculos", () => {
    const links = [{ event_id: "b", requires_id: "a" }];
    expect(requirementCycle(links, "a", ["b"])).toBe(true);
    expect(requirementCycle(links, "c", ["b"])).toBe(false);
  });
});

describe("numeração", () => {
  it("renumera capítulos sem nome e pula o prólogo", () => {
    const c = numberChapters([ch("p", { title: "Prólogo" }), ch("a", { title: "Capítulo 3" }), ch("b", { title: "A fuga" }), ch("c", { title: "Capítulo 1" })]);
    expect(c.map((x) => x.title)).toEqual(["Prólogo", "Capítulo 1", "A fuga", "Capítulo 3"]);
    expect(c.map((x) => chapterLabel(c, x.id))).toEqual(["Prólogo", "Capítulo 1", "2. A fuga", "Capítulo 3"]);
  });
  it("alinha a linha do tempo à leitura sem mexer nos eventos soltos", () => {
    const c = chapters(2);
    const events = [ev("b", { position: 1, chapter_id: "c2" }), ev("solto", { position: 2 }), ev("a", { position: 3, chapter_id: "c1" })];
    expect(alignToReading(events, c)).toEqual(["a", "solto", "b"]);
  });
});

describe("estruturas", () => {
  it("têm ordem de planejamento completa", () => {
    for (const s of STRUCTURES) expect([...s.planOrder].sort()).toEqual(s.beats.map((b) => b.key).sort());
  });
  it("sugere o próximo marco começando pelo fim", () => {
    const s = getStructure("sete_pontos");
    expect(nextBeat(s, [])?.key).toBe("resolucao");
    expect(nextBeat(s, [{ beat: "resolucao" }])?.key).toBe("gancho");
  });
});

describe("writtenWords", () => {
  it("casa pelo título, com ou sem o número", () => {
    const r = writtenWords(
      [{ id: "1", title: "O chamado" }, { id: "2", title: "Capítulo 2" }, { id: "3", title: "Capítulo 3" }, { id: "4", title: "?" }],
      [{ title: "Capítulo 1: O Chamado", words: 900 }, { title: "CAPÍTULO 2", words: 500 }],
    );
    expect(Object.fromEntries(r)).toEqual({ 1: 900, 2: 500 });
  });
});

describe("matchManuscript", () => {
  it("liga um capítulo sem nome ao do manuscrito pelo número, sem confundir nomes diferentes", () => {
    const r = matchManuscript([{ id: "1", title: "Capítulo 2" }, { id: "2", title: "Capítulo 3: A volta" }], [{ title: "Capítulo 2: A fuga" }, { title: "Capítulo 3: Outro" }]);
    expect([...r]).toEqual([["1", 0]]);
  });
});

describe("reviewStory", () => {
  const keys = (d: StoryData) => reviewStory(d).issues.map((i) => i.key);
  it("não reclama de um plano vazio nem de um plano coerente", () => {
    expect(keys(data({}))).toEqual([]);
    const c = chapters(2);
    const events = [ev("pista", { kind: "informacao", chapter_id: "c1" }), ev("fim", { chapter_id: "c2" })];
    expect(keys(data({ chapters: c, events, links: [{ event_id: "fim", requires_id: "pista" }] }))).toEqual([]);
  });
  it("encontra dependência invertida, evento solto e capítulo vazio", () => {
    const c = [ch("c1"), ch("c2"), ch("c3", { content: null }), ch("c4", { content: null, is_open: true })];
    const events = [ev("fim", { chapter_id: "c1" }), ev("pista", { chapter_id: "c2" }), ev("solto")];
    const r = reviewStory(data({ chapters: c, events, links: [{ event_id: "fim", requires_id: "pista" }] }));
    expect(r.issues.map((i) => i.key)).toEqual(["ordem", "sem_capitulo", "capitulo_vazio"]);
    expect(r.issues[2].items.map((i) => i.chapterId)).toEqual(["c3"]);
    expect(r.questions.map((q) => q.chapterId)).toEqual(["c4"]);
  });
  it("avisa sobre marco fora do lugar e trama que some", () => {
    const c = chapters(12);
    const events = [
      ev("m", { beat: "ponto_medio", chapter_id: "c1", thread_id: "t" }),
      ev("r", { beat: "resolucao", chapter_id: "c12", thread_id: "t" }),
    ];
    const r = reviewStory(data({ chapters: c, events, structure: "sete_pontos", threads: [{ id: "t", project_id: "p", name: "Fé", color: "#000000", position: 0 }] }));
    expect(r.issues.find((i) => i.key === "ritmo")?.items.map((i) => i.eventId)).toEqual(["m"]);
    expect(r.issues.find((i) => i.key === "trama_some")?.items).toHaveLength(1);
  });
});
