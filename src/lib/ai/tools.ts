import type Anthropic from "@anthropic-ai/sdk";

const justificativa = { type: "string", description: "Por que esta mudança ajuda, em uma ou duas frases, citando os dados do projeto." } as const;

/**
 * Ferramentas do assistente. Nenhuma altera dados: cada chamada vira uma
 * sugestão pendente que o autor aprova ou recusa na interface.
 */
export const ASSISTANT_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "propor_atividade",
    description: "Propõe uma nova atividade para o planejador. Fica pendente até o autor aprovar.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["nome", "descricao", "inicio", "fim", "fase", "justificativa"],
      properties: {
        nome: { type: "string" },
        descricao: { type: "string" },
        inicio: { type: "string", description: "Data AAAA-MM-DD" },
        fim: { type: "string", description: "Data AAAA-MM-DD, igual ou depois do início" },
        fase: { type: ["string", "null"], description: "Nome de uma fase existente, ou null" },
        justificativa,
      },
    },
  },
  {
    name: "propor_metas_escrita",
    description: "Propõe novas metas de escrita (palavras e prazo). Campos null mantêm o valor atual. Fica pendente até o autor aprovar.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["meta_total", "meta_semanal", "meta_diaria", "prazo", "justificativa"],
      properties: {
        meta_total: { type: ["integer", "null"] },
        meta_semanal: { type: ["integer", "null"] },
        meta_diaria: { type: ["integer", "null"] },
        prazo: { type: ["string", "null"], description: "Data AAAA-MM-DD da primeira versão" },
        justificativa,
      },
    },
  },
  {
    name: "propor_nota_narrativa",
    description: "Propõe um item para a organização narrativa (personagem, local, pendência etc.). Fica pendente até o autor aprovar.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["tipo", "titulo", "conteudo", "justificativa"],
      properties: {
        tipo: { type: "string", enum: ["capitulo", "cena", "personagem", "local", "universo", "observacao", "pendencia"] },
        titulo: { type: "string" },
        conteudo: { type: "string" },
        justificativa,
      },
    },
  },
];

export const TOOL_KIND: Record<string, string> = {
  propor_atividade: "ia_atividade",
  propor_metas_escrita: "ia_metas",
  propor_nota_narrativa: "ia_narrativa",
};
