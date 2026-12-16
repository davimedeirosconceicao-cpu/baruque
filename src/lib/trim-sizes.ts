// Formatos (dimensões) usuais de livro no Brasil e a média de palavras por
// página de cada um, com miolo em corpo 11 a 12 e margens comuns. São
// estimativas: fonte, entrelinha e margens mudam bastante o número real.

export type TrimSize = { key: string; label: string; w: number; h: number; wordsPerPage: number; compare: string; use: string };

export const TRIM_SIZES: TrimSize[] = [
  { key: "10.5x15", label: "10,5 × 15 cm", w: 10.5, h: 15, wordsPerPage: 170, compare: "Do tamanho de um celular grande", use: "Livro de bolso" },
  { key: "12x18", label: "12 × 18 cm", w: 12, h: 18, wordsPerPage: 230, compare: "Cabe na palma, com os dedos passando da borda", use: "Romances compactos e infantojuvenil" },
  { key: "14x21", label: "14 × 21 cm", w: 14, h: 21, wordsPerPage: 280, compare: "Mais ou menos do tamanho de uma mão aberta", use: "Padrão do romance brasileiro" },
  { key: "15.5x23", label: "15,5 × 23 cm", w: 15.5, h: 23, wordsPerPage: 330, compare: "Um pouco maior que uma mão aberta", use: "Padrão da Amazon KDP (6 × 9 pol.)" },
  { key: "16x23", label: "16 × 23 cm", w: 16, h: 23, wordsPerPage: 350, compare: "Do tamanho de um caderno pequeno", use: "Edições mais encorpadas" },
  { key: "21x28", label: "21 × 28 cm", w: 21, h: 28, wordsPerPage: 450, compare: "Quase uma folha A4", use: "Álbuns, HQ e livros ilustrados" },
];

export const DEFAULT_WORDS_PER_PAGE = 250;

export function wordsPerPage(trim: string | null | undefined): number {
  return TRIM_SIZES.find((t) => t.key === trim)?.wordsPerPage ?? DEFAULT_WORDS_PER_PAGE;
}

/** Mão adulta média, do pulso à ponta do dedo médio, para comparação visual. */
export const HAND = { w: 8.5, h: 18.5 } as const;
