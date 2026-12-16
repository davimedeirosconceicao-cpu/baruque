// Gêneros, subgêneros e classes da CDD usados no cadastro do livro.
//
// Fonte: Classificação Decimal de Dewey (CDD 23), classe 800 (Literatura),
// e a Tabela 3 de subdivisões de forma literária: -1 Poesia, -2 Teatro,
// -3 Ficção, -4 Ensaios, -5 Oratória, -6 Cartas, -7 Sátira e humor,
// -8 Escritos diversos. Os tipos de ficção seguem a Tabela 3-B (-3081 histórica,
// -3085 de amor, -3087 aventura, -30872 policial e suspense, -30873 terror,
// -30874 faroeste, -30876 ficção científica). Romance, novela e conto são as
// subdivisões da forma ficção (-3) na prática editorial brasileira.
//
// Gênero = forma da obra; subgênero = tipo de história; CDD = código da ficha
// catalográfica. As listas são separadas e o subgênero depende do gênero.

export type FormGroup =
  | "ficcao"
  | "poesia"
  | "teatro"
  | "ensaio"
  | "oratoria"
  | "cartas"
  | "humor"
  | "cronica"
  | "memorias"
  | "aforismos"
  | "hq";

export type Genre = { label: string; group: FormGroup; cdd: string };

/** Gêneros literários, na ordem da Tabela 3 da CDD. */
export const GENRES: Genre[] = [
  { label: "Romance", group: "ficcao", cdd: "-3 Ficção" },
  { label: "Novela", group: "ficcao", cdd: "-3 Ficção" },
  { label: "Conto", group: "ficcao", cdd: "-3 Ficção" },
  { label: "Poesia", group: "poesia", cdd: "-1 Poesia" },
  { label: "Teatro / dramaturgia", group: "teatro", cdd: "-2 Teatro" },
  { label: "Ensaio literário", group: "ensaio", cdd: "-4 Ensaios" },
  { label: "Oratória / discursos", group: "oratoria", cdd: "-5 Oratória" },
  { label: "Cartas / epistolar", group: "cartas", cdd: "-6 Cartas" },
  { label: "Sátira e humor", group: "humor", cdd: "-7 Sátira e humor" },
  { label: "Crônica", group: "cronica", cdd: "-8 Escritos diversos" },
  { label: "Diário / memórias", group: "memorias", cdd: "-8 Escritos diversos" },
  { label: "Aforismos e provérbios", group: "aforismos", cdd: "-8 Escritos diversos" },
  { label: "Romance gráfico / HQ", group: "hq", cdd: "741.5 Histórias em quadrinhos" },
];

const FICTION_CHRISTIAN = [
  "Fantasia cristã",
  "Ficção cristã contemporânea",
  "Romance cristão (amoroso)",
  "Ficção bíblica",
  "Ficção histórica cristã",
  "Alegoria cristã",
  "Suspense cristão",
  "Ficção especulativa cristã",
  "Distopia cristã",
  "Parábola / fábula",
];

const FICTION_GENERAL = [
  // Tabela 3-B (tipos de ficção)
  "Ficção histórica",
  "Ficção realista / social",
  "Romance de amor",
  "Aventura",
  "Policial",
  "Suspense / thriller",
  "Espionagem",
  "Mistério",
  "Terror",
  "Faroeste",
  "Ficção científica",
  // usuais no mercado editorial
  "Fantasia épica",
  "Fantasia urbana",
  "Realismo mágico",
  "Distopia",
  "Drama",
  "Amadurecimento (coming of age)",
  "Ficção psicológica",
];

/** Subgêneros por grupo de forma. `christian` são as sugestões principais. */
export const SUBGENRES_BY_GROUP: Record<FormGroup, { christian: string[]; general: string[] }> = {
  ficcao: { christian: FICTION_CHRISTIAN, general: FICTION_GENERAL },
  hq: { christian: FICTION_CHRISTIAN, general: [...FICTION_GENERAL, "Mangá", "Tirinhas"] },
  poesia: {
    christian: ["Poesia devocional", "Poesia sacra / salmódica", "Poesia narrativa bíblica"],
    general: ["Poesia lírica", "Poesia épica", "Soneto", "Haicai", "Cordel", "Poesia narrativa", "Verso livre", "Poesia infantil"],
  },
  teatro: {
    christian: ["Auto / teatro religioso", "Drama bíblico", "Esquete para igreja"],
    general: ["Tragédia", "Comédia", "Drama", "Tragicomédia", "Monólogo", "Musical", "Teatro infantil"],
  },
  ensaio: {
    christian: ["Ensaio sobre fé e cultura", "Ensaio sobre fé e literatura"],
    general: ["Ensaio crítico", "Ensaio pessoal", "Ensaio filosófico"],
  },
  oratoria: {
    christian: ["Mensagens e prédicas literárias"],
    general: ["Discursos", "Declamação", "Debates"],
  },
  cartas: {
    christian: ["Cartas devocionais", "Cartas pastorais"],
    general: ["Romance epistolar", "Cartas pessoais", "Cartas abertas"],
  },
  humor: {
    christian: ["Humor cristão"],
    general: ["Sátira", "Paródia", "Humor"],
  },
  cronica: {
    christian: ["Crônica devocional"],
    general: ["Crônica do cotidiano", "Crônica humorística", "Crônica reflexiva"],
  },
  memorias: {
    christian: ["Testemunho"],
    general: ["Memórias", "Diário", "Autoficção"],
  },
  aforismos: {
    christian: ["Provérbios e sabedoria cristã"],
    general: ["Aforismos", "Epigramas", "Máximas"],
  },
};

export const LIST_SEPARATOR = ", ";

export function splitList(v: string | null | undefined): string[] {
  return (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Subgêneros disponíveis para os gêneros escolhidos, sem repetição. */
export function subgenresFor(genres: string[]): { christian: string[]; general: string[] } {
  const groups = new Set(GENRES.filter((g) => genres.includes(g.label)).map((g) => g.group));
  const christian: string[] = [];
  const general: string[] = [];
  for (const g of groups) {
    for (const s of SUBGENRES_BY_GROUP[g].christian) if (!christian.includes(s)) christian.push(s);
    for (const s of SUBGENRES_BY_GROUP[g].general) if (!general.includes(s)) general.push(s);
  }
  return { christian, general };
}

// CDD ------------------------------------------------------------------------

export type CddClass = { code: string; label: string };
export type CddGroup = { group: string; classes: CddClass[] };

const FORMS: [string, string][] = [
  ["1", "poesia"],
  ["2", "teatro"],
  ["3", "ficção"],
  ["4", "ensaios"],
  ["5", "oratória"],
  ["6", "cartas"],
  ["7", "sátira e humor"],
  ["8", "escritos diversos (crônica, diário, memórias)"],
];

/** Literaturas com subdivisão de forma. `base` com 3 dígitos terminando em 0 vira 81x; senão base + ".x". */
const LITERATURES: { base: string; name: string }[] = [
  { base: "869", name: "Literatura brasileira e portuguesa" },
  { base: "810", name: "Literatura norte-americana em inglês" },
  { base: "820", name: "Literatura inglesa" },
  { base: "830", name: "Literatura alemã" },
  { base: "840", name: "Literatura francesa" },
  { base: "850", name: "Literatura italiana" },
  { base: "860", name: "Literatura espanhola" },
  { base: "870", name: "Literatura latina" },
  { base: "880", name: "Literatura grega clássica" },
  { base: "889", name: "Literatura grega moderna" },
  { base: "891.7", name: "Literatura russa" },
  { base: "892.4", name: "Literatura hebraica" },
  { base: "892.7", name: "Literatura árabe" },
  { base: "895.1", name: "Literatura chinesa" },
  { base: "895.6", name: "Literatura japonesa" },
  { base: "895.7", name: "Literatura coreana" },
];

function formCode(base: string, form: string): string {
  if (/^\d\d0$/.test(base)) return base.slice(0, 2) + form;
  return base.includes(".") ? base + form : `${base}.${form}`;
}

function cdd(code: string, label: string): CddClass {
  return { code, label: `${code} · ${label}` };
}

export const CDD_GROUPS: CddGroup[] = [
  {
    group: "Sugestões para ficção cristã",
    classes: [
      cdd("869.3", "Literatura brasileira: ficção"),
      cdd("813", "Literatura norte-americana: ficção (obras traduzidas)"),
      cdd("823", "Literatura inglesa: ficção (obras traduzidas)"),
      cdd("869.1", "Literatura brasileira: poesia"),
      cdd("869.8", "Literatura brasileira: crônica e escritos diversos"),
      cdd("741.5", "Histórias em quadrinhos e romance gráfico"),
      cdd("242", "Literatura devocional cristã"),
    ],
  },
  {
    group: "Literatura em geral (800)",
    classes: [
      cdd("800", "Literatura e retórica"),
      cdd("801", "Filosofia e teoria da literatura"),
      cdd("807", "Ensino da literatura"),
      cdd("808", "Retórica e coletâneas de várias literaturas"),
      cdd("808.8", "Coletâneas de textos de várias literaturas"),
      cdd("809", "História e crítica de várias literaturas"),
    ],
  },
  ...LITERATURES.map((l) => ({
    group: `${l.name} (${l.base})`,
    classes: [cdd(l.base, l.name), ...FORMS.map(([f, name]) => cdd(formCode(l.base, f), `${l.name}: ${name}`))],
  })),
  {
    group: "Outras literaturas (839 a 899)",
    classes: [
      cdd("839", "Outras literaturas germânicas (holandesa, escandinavas)"),
      cdd("849", "Literaturas occitana e catalã"),
      cdd("859", "Literatura romena e reto-romana"),
      cdd("891", "Literaturas indo-europeias orientais e célticas"),
      cdd("892", "Literaturas afro-asiáticas semíticas"),
      cdd("893", "Literaturas afro-asiáticas não semíticas"),
      cdd("894", "Literaturas altaicas, urálicas e outras"),
      cdd("895", "Literaturas do leste e sudeste asiático"),
      cdd("896", "Literaturas africanas"),
      cdd("897", "Literaturas indígenas da América do Norte"),
      cdd("898", "Literaturas indígenas da América do Sul"),
      cdd("899", "Literaturas austronésias e outras"),
    ],
  },
  {
    group: "Fora da classe 800",
    classes: [
      cdd("028.5", "Leitura para crianças e jovens"),
      cdd("220.95", "Narrativas bíblicas recontadas"),
      cdd("248.4", "Vida cristã (não ficção devocional)"),
    ],
  },
];

export const CDD_CLASSES: CddClass[] = CDD_GROUPS.flatMap((g) => g.classes).filter(
  (c, i, all) => all.findIndex((o) => o.code === c.code) === i,
);

/** Acha a classe guardada (pelo rótulo ou pelo código no início do rótulo). */
export function findCdd(stored: string | null | undefined): CddClass | undefined {
  if (!stored) return undefined;
  const code = stored.split(" ·")[0].trim();
  return CDD_CLASSES.find((c) => c.label === stored || c.code === code);
}
