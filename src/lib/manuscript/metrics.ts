// Métricas extraídas do texto real do manuscrito.

export type Chapter = { title: string; words: number };
export type TextMetrics = {
  words: number;
  chars: number;
  charsNoSpaces: number;
  chapters: Chapter[];
};

const WORD = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu;

export function countWords(text: string) {
  return text.match(WORD)?.length ?? 0;
}

/** Títulos de capítulo reconhecidos em texto simples. */
const CHAPTER_LINE =
  /^\s*(?:cap[ií]tulo|chapter|parte|pr[óo]logo|ep[ií]logo|interl[úu]dio)\b.{0,80}$|^\s*(?:[IVXLC]+|\d{1,3})\s*[.)–—-]?\s*$/i;

export function isChapterHeading(line: string) {
  const t = line.trim();
  return t.length > 0 && t.length <= 90 && CHAPTER_LINE.test(t);
}

/**
 * Divide o texto em capítulos.
 * `headings` são títulos vindos da estrutura do documento (estilos Título 1/2 do Word).
 * Sem títulos de estrutura, procura linhas como "Capítulo 3", "Prólogo" ou "IV".
 */
export function splitChapters(paragraphs: string[], headings?: Set<number>): Chapter[] {
  const isHead = (i: number) => (headings && headings.size ? headings.has(i) : isChapterHeading(paragraphs[i]));
  const chapters: Chapter[] = [];
  let current: Chapter | null = null;
  let before = 0;
  paragraphs.forEach((p, i) => {
    if (isHead(i)) {
      current = { title: p.trim().slice(0, 90), words: 0 };
      chapters.push(current);
    } else if (current) {
      current.words += countWords(p);
    } else {
      before += countWords(p);
    }
  });
  if (chapters.length && before > 50) chapters.unshift({ title: "Antes do primeiro capítulo", words: before });
  return chapters;
}

export function measure(paragraphs: string[], headings?: Set<number>): TextMetrics {
  const text = paragraphs.join("\n");
  return {
    words: countWords(text),
    chars: paragraphs.reduce((s, p) => s + Array.from(p).length, 0),
    charsNoSpaces: Array.from(text.replace(/\s/g, "")).length,
    chapters: splitChapters(paragraphs, headings),
  };
}
