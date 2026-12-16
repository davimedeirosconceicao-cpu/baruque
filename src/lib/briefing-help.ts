import type { HelpContent } from "@/components/ui/field-help";

// Textos de ajuda da etapa "Proposta narrativa" do cadastro.
export const PROPOSAL_HELP: Record<string, HelpContent> = {
  premise: {
    what: "A ideia central do livro em uma ou duas frases: quem é o protagonista, o que ele quer, o que impede e o que está em jogo se ele falhar.",
    why: "A premissa é a bússola do projeto. Toda cena que não serve a ela vira candidata a corte, e é a frase que você vai usar para apresentar o livro a editoras, leitores beta e na divulgação.",
    examples: [
      "Uma jovem escriba descobre que os pergaminhos que copia estão sendo adulterados e precisa escolher entre a segurança da família e expor a mentira que governa sua cidade.",
      "Depois de perder a filha, um pastor de vilarejo aceita guiar estrangeiros por uma montanha temida, sem saber que um deles veio para destruir sua comunidade.",
    ],
  },
  synopsis: {
    what: "Um resumo da história com começo, meio e fim, incluindo o final. Não é texto de contracapa: é para você e para quem vai planejar o livro com você. Um a três parágrafos bastam.",
    why: "Escrever a sinopse antes revela buracos no enredo cedo, quando ainda é barato consertar. Ela também serve de base para o planejamento por capítulos e para propostas a editoras.",
    examples: [
      "Começo: quem é o protagonista e o que muda a vida dele. Meio: as tentativas, os erros e a grande virada. Clímax: o confronto decisivo. Desfecho: o que mudou nele e no mundo.",
      "Lia vive copiando textos sagrados no mosteiro até encontrar uma página proibida. Ao investigar, perde a proteção do mestre e é caçada pelo conselho. No clímax, escolhe ler a verdade em praça pública. No fim, a cidade se divide, mas Lia encontra um povo disposto a recomeçar.",
    ],
  },
  central_theme: {
    what: "O assunto profundo que a história explora por baixo dos acontecimentos, em poucas palavras.",
    why: "O tema dá unidade ao livro. Ajuda a escolher quais cenas, símbolos, conflitos e personagens secundários entram, e faz a história parecer coesa mesmo quando é longa.",
    examples: ["Fidelidade em tempos de perda", "O perdão que custa caro", "Identidade e chamado", "Graça versus mérito", "Coragem para dizer a verdade"],
  },
  core_message: {
    what: "A reflexão que você espera que o leitor leve consigo: o que a história afirma sobre o tema.",
    why: "Na ficção cristã, ter a mensagem clara ajuda a evitar o tom de sermão. Quando você sabe o que quer dizer, a mensagem pode surgir das escolhas e consequências dos personagens, e não de discursos.",
    examples: [
      "Deus continua presente mesmo quando parece calado.",
      "A verdadeira força está em servir.",
      "Ninguém está longe demais para ser alcançado pela graça.",
    ],
  },
  reader_experience: {
    what: "Como o leitor deve se sentir durante a leitura e ao fechar o livro. Pense no tipo de experiência, não no enredo.",
    why: "A experiência define ritmo, tamanho dos capítulos, quantidade de ganchos e até o formato. Também ajuda a escolher os livros de referência certos e a falar com o público certo.",
    examples: [
      "Uma aventura que não dá vontade de largar, com fôlego de série.",
      "Uma leitura lenta e contemplativa, para ler com um café e sublinhar frases.",
      "Rir e se emocionar no mesmo capítulo, como numa conversa entre amigos.",
    ],
  },
  voice_tone: {
    what: "Quem narra (primeira ou terceira pessoa), em que tempo verbal, com que linguagem (formal, coloquial, poética, arcaica), o ritmo das frases e o lugar do humor.",
    why: "A voz é o que o leitor reconhece como o seu estilo. Decidir antes evita reescrever capítulos inteiros por inconsistência e facilita o trabalho de revisores.",
    examples: [
      "Terceira pessoa próxima da protagonista, no passado, com frases curtas nas cenas de ação.",
      "Primeira pessoa, tom de diário, linguagem simples e bem-humorada.",
      "Narrador de fábula, solene, com ecos da linguagem bíblica.",
    ],
  },
  emotions: {
    what: "As emoções principais que as cenas devem provocar e como elas mudam ao longo do livro.",
    why: "Emoção é o que faz o leitor lembrar e recomendar o livro. Pensar nela ajuda a planejar picos e respiros, para a leitura não ficar tensa ou morna o tempo todo.",
    examples: [
      "Tensão e medo na primeira metade, esperança e alívio no final.",
      "Saudade, ternura e consolo.",
      "Espanto diante do sobrenatural, depois coragem.",
    ],
  },
  atmosphere: {
    what: "O clima do mundo e das cenas: luz, tempo, ambientes, sons e a sensação geral de estar dentro da história.",
    why: "A atmosfera alimenta as descrições, o moodboard e a capa, e liga o texto à identidade visual do livro. Uma atmosfera definida deixa o mundo memorável.",
    examples: [
      "Vilarejo de montanha, frio, neblina e sinos ao longe.",
      "Cidade dourada e opressiva, mercados barulhentos e templos silenciosos.",
      "Floresta antiga, luminosa de dia e ameaçadora à noite.",
    ],
  },
};
