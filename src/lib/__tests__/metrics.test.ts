import { describe, expect, it } from "vitest";
import { countWords, isChapterHeading, measure } from "../manuscript/metrics";

describe("countWords", () => {
  it("conta palavras em português com acentos, hífens e apóstrofos", () => {
    expect(countWords("Era uma vez — disse o guarda-chuva d’água, às 3 horas.")).toBe(10);
    expect(countWords("")).toBe(0);
    expect(countWords("  \n ")).toBe(0);
  });
});

describe("capítulos", () => {
  it("reconhece títulos comuns", () => {
    expect(isChapterHeading("Capítulo 1")).toBe(true);
    expect(isChapterHeading("CAPÍTULO DOIS: O rolo")).toBe(true);
    expect(isChapterHeading("Prólogo")).toBe(true);
    expect(isChapterHeading("IV")).toBe(true);
    expect(isChapterHeading("12.")).toBe(true);
    expect(isChapterHeading("O capitão chegou cedo naquela manhã fria.")).toBe(false);
  });

  it("mede palavras por capítulo e caracteres", () => {
    const m = measure(["Prólogo", "A noite caiu.", "Capítulo 1", "Baruque escreveu tudo de novo.", "Fim."]);
    expect(m.words).toBe(1 + 3 + 2 + 5 + 1);
    expect(m.chapters).toEqual([
      { title: "Prólogo", words: 3 },
      { title: "Capítulo 1", words: 6 },
    ]);
    expect(m.charsNoSpaces).toBe("PrólogoAnoitecaiu.Capítulo1Baruqueescreveutudodenovo.Fim.".length);
  });

  it("usa os títulos da estrutura do documento quando existem", () => {
    const m = measure(["O Rolo", "texto um dois", "A Fuga", "três quatro"], new Set([0, 2]));
    expect(m.chapters.map((c) => c.words)).toEqual([3, 2]);
  });
});

describe("palavras mais usadas", () => {
  it("conta palavras sem artigos e preposições, ignorando os títulos de capítulo", () => {
    const m = measure(["Capítulo 1", "A espada de Baruque brilhou.", "Baruque ergueu a espada e a espada cantou.", "Baruque riu."]);
    expect(m.topWords).toEqual([
      { word: "baruque", count: 3 },
      { word: "espada", count: 3 },
    ]);
  });

  it("documento vazio gera métricas zeradas", () => {
    expect(measure([])).toEqual({ words: 0, chars: 0, charsNoSpaces: 0, chapters: [], topWords: [] });
  });
});
