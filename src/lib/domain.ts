// Vocabulário de domínio da Baruque: rótulos em português para os valores
// guardados no banco. Gênero literário, subgênero e classificação
// bibliográfica são conceitos distintos e ficam em listas separadas.

export const LITERARY_GENRES = [
  "Romance",
  "Novela",
  "Conto / coletânea de contos",
  "Crônica",
  "Poesia",
  "Teatro / dramaturgia",
  "Romance gráfico / HQ",
] as const;

export const SUBGENRES = [
  "Fantasia cristã",
  "Fantasia épica",
  "Fantasia urbana",
  "Alegoria",
  "Ficção bíblica",
  "Ficção histórica",
  "Romance (amoroso)",
  "Suspense",
  "Mistério",
  "Aventura",
  "Drama",
  "Ficção científica",
  "Distopia",
  "Realismo mágico",
] as const;

/**
 * Classes da Classificação Decimal de Dewey (CDD) mais comuns para ficção,
 * usadas como referência na ficha catalográfica e no cadastro de ISBN.
 * O autor pode registrar outra classe; a confirmação final é do bibliotecário
 * ou da agência do ISBN.
 */
export const BIBLIOGRAPHIC_CLASSES = [
  { code: "869.3", label: "869.3 · Literatura brasileira: ficção" },
  { code: "869.1", label: "869.1 · Literatura brasileira: poesia" },
  { code: "869.8", label: "869.8 · Literatura brasileira: crônica e outros" },
  { code: "028.5", label: "028.5 · Literatura infantojuvenil" },
  { code: "813", label: "813 · Ficção norte-americana (tradução)" },
  { code: "823", label: "823 · Ficção inglesa (tradução)" },
  { code: "248.4", label: "248.4 · Vida cristã (não ficção devocional)" },
] as const;

export const TARGET_AUDIENCES = [
  "Leitores cristãos de ficção",
  "Jovens cristãos",
  "Público geral (ficção com valores cristãos)",
  "Famílias e leitura compartilhada",
  "Igrejas, células e grupos de estudo",
] as const;

export const AGE_RANGES = [
  "Infantil (até 8 anos)",
  "Infantojuvenil (9 a 12 anos)",
  "Juvenil / YA (13 a 17 anos)",
  "Novo adulto (18 a 25 anos)",
  "Adulto",
  "Todas as idades",
] as const;

export const FORMATS = [
  "Livro impresso (brochura)",
  "Livro impresso (capa dura)",
  "E-book",
  "Audiolivro",
  "Impresso e e-book",
  "Publicação seriada (web/newsletter)",
] as const;

export const MEASURE_UNITS = {
  words: "Palavras",
  pages: "Páginas",
  chars: "Caracteres",
} as const;
export type MeasureUnit = keyof typeof MEASURE_UNITS;

export const PROJECT_STAGES = {
  concepcao: "Concepção",
  design: "Design de produto",
  planejamento_narrativo: "Planejamento narrativo",
  escrita: "Escrita do manuscrito",
  revisao: "Revisão e ajustes",
  concluido: "Primeira versão concluída",
} as const;
export type ProjectStage = keyof typeof PROJECT_STAGES;

export const MOOD_CATEGORIES = {
  paleta: "Paleta de cores",
  atmosfera: "Atmosfera",
  cenarios: "Cenários",
  arquitetura: "Arquitetura",
  vestuario: "Vestuário",
  simbolos: "Elementos simbólicos",
  estilo: "Estilo artístico",
  referencias: "Referências estéticas",
} as const;
export type MoodCategory = keyof typeof MOOD_CATEGORIES;

export const REFERENCE_KINDS = {
  book: "Livro",
  author: "Autor",
  film: "Filme ou série",
  other: "Outra obra",
  link: "Link externo",
} as const;
export type ReferenceKind = keyof typeof REFERENCE_KINDS;

// Planejador -----------------------------------------------------------------

export const ACTIVITY_STATUS = {
  nao_iniciada: "Não iniciada",
  em_andamento: "Em andamento",
  em_revisao: "Em revisão",
  concluida: "Concluída",
  atrasada: "Atrasada",
  cancelada: "Cancelada",
} as const;
export type ActivityStatus = keyof typeof ACTIVITY_STATUS;

export const PRIORITIES = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Urgente",
} as const;
export type Priority = keyof typeof PRIORITIES;

export const PEOPLE_ROLES = {
  autor: "Autor",
  coautor: "Coautor",
  revisor: "Revisor",
  leitor_critico: "Leitor crítico",
  ilustrador: "Ilustrador",
  designer: "Designer",
  outro: "Outro colaborador",
} as const;
export type PersonRole = keyof typeof PEOPLE_ROLES;

export const RESOURCE_KINDS = {
  ferramenta: "Ferramenta",
  servico: "Serviço",
  material: "Material",
  fornecedor: "Fornecedor",
} as const;
export type ResourceKind = keyof typeof RESOURCE_KINDS;

export const BUDGET_CATEGORIES = {
  revisao: "Revisão",
  leitura_critica: "Leitura crítica",
  ilustracao: "Ilustração",
  capa: "Capa",
  diagramacao: "Diagramação",
  ferramentas: "Ferramentas e assinaturas",
  cursos: "Cursos e mentorias",
  isbn: "ISBN e registros",
  impressao: "Impressão",
  outros: "Outros",
} as const;
export type BudgetCategory = keyof typeof BUDGET_CATEGORIES;

export const DEFAULT_PHASES = [
  "Concepção do livro",
  "Design de produto",
  "Planejamento narrativo",
  "Desenvolvimento do manuscrito",
  "Revisão e ajustes",
] as const;

// Manuscrito -----------------------------------------------------------------

export const NARRATIVE_KINDS = {
  capitulo: "Capítulos",
  cena: "Cenas",
  personagem: "Personagens",
  local: "Locais",
  universo: "Universo ficcional",
  observacao: "Observações",
  pendencia: "Pendências narrativas",
} as const;
export type NarrativeKind = keyof typeof NARRATIVE_KINDS;

export const BRIEFING_STEPS = [
  { key: "identificacao", label: "Identificação" },
  { key: "caracteristicas", label: "Características literárias" },
  { key: "dimensao", label: "Dimensão da obra" },
  { key: "proposta", label: "Premissa e proposta" },
  { key: "contexto", label: "Contexto do projeto" },
] as const;
