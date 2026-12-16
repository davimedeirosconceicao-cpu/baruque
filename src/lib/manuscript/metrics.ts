// Métricas extraídas do texto real do manuscrito.

export type Chapter = { title: string; words: number };
export type TextMetrics = {
  words: number;
  chars: number;
  charsNoSpaces: number;
  chapters: Chapter[];
  topWords: WordCount[];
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
    // Títulos de capítulo não entram no ranking, senão "capítulo" lideraria sempre
    topWords: topWords(headings?.size ? paragraphs.filter((_, i) => !headings.has(i)) : paragraphs.filter((p) => !isChapterHeading(p))),
  };
}

export type WordCount = { word: string; count: number };

/**
 * Palavras que aparecem em qualquer texto em português (artigos, preposições,
 * pronomes, verbos auxiliares). Ficam de fora do ranking de palavras mais usadas.
 */
const STOPWORDS = new Set(
  `a à às ao aos aquela aquelas aquele aqueles aquilo as até com como da das de dela delas dele deles depois do dos e é ela elas ele eles em entre era eram essa essas esse esses esta está estão estas estava estavam este estes eu foi fomos for foram fosse fossem fui há isso isto já lá lhe lhes mais mas me mesmo meu meus minha minhas muito na não nas nem no nos nós num numa o os ou para pela pelas pelo pelos por porque quando que quem se sem ser será seu seus só sua suas também te tem têm tinha tinham tu tua tuas teu teus um uma umas uns você vocês vos ainda assim aqui ali então onde sobre sim tão tudo todo toda todos todas cada outro outra outros outras qual quais lo la los las tal pois enquanto ter ser estar havia houve ia iam vai vão sou somos seja sejam está estou estava fez faz fazer pode podia disse diz dizer ao pra pro né nas num dum duma desse dessa deste desta nesse nessa neste nesta naquele naquela daquele daquela àquele àquela me mim comigo contigo consigo si lhe nosso nossa nossos nossas vosso vossa dela nele nela neles nelas dele deles`.split(
    /\s+/,
  ),
);

/** As palavras com mais ocorrências no texto, sem as palavras de ligação. */
export function topWords(paragraphs: string[], limit = 40): WordCount[] {
  const counts = new Map<string, number>();
  for (const p of paragraphs) {
    for (const raw of p.match(WORD) ?? []) {
      const w = raw.toLocaleLowerCase("pt-BR").replace(/’/g, "'");
      if (w.length < 3 || /^\d+$/.test(w) || STOPWORDS.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  }
  return Array.from(counts, ([word, count]) => ({ word, count }))
    .filter((w) => w.count > 1)
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word, "pt-BR"))
    .slice(0, limit);
}
