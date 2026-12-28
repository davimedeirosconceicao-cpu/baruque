// Vocabulário de domínio da Baruque: rótulos em português para os valores
// guardados no banco.

// Gêneros, subgêneros e CDD ficam em ./taxonomy.ts; públicos em ./audiences.ts.

export const FORMATS = [
  "Livro impresso (brochura)",
  "Livro impresso (capa dura)",
  "Livro de bolso",
  "E-book",
  "Audiolivro",
  "Publicação seriada (web/newsletter)",
  "Edição de colecionador",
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

// Eventos e Capítulos ---------------------------------------------------------

export const STORY_EVENT_KINDS = {
  evento: "Evento-chave",
  informacao: "Informação-chave",
  desenvolvimento: "Desenvolvimento",
} as const;
export type StoryEventKind = keyof typeof STORY_EVENT_KINDS;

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
] as const;
// Estágio, prazo, horas, orçamento e recursos são perguntados no Planejador,
// antes de gerar o planejamento sugerido.
