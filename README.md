# Baruque

Plataforma de gestão de projetos literários. Ajuda escritores, inicialmente de ficção cristã, a enxergar o livro como obra, produto, projeto e manuscrito, desde a concepção até a primeira versão completa.

A plataforma tem quatro módulos integrados (Design de Produto, Planejador de Projetos, Eventos e Capítulos e Manuscrito), mais a Visão geral de cada livro e um assistente de IA contextual.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) com TypeScript e Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres, autenticação (e-mail e Google), Storage e Row Level Security
- Busca de livros: Google Books API e Open Library

## Estrutura

```
src/
  app/(auth)        login e cadastro
  app/(app)         área logada: projetos, módulos e configurações
  app/api/livros    busca bibliográfica (Google Books + Open Library)
  components/       interface (ui/, shell/, design/, auth/)
  lib/actions/      Server Actions (sempre validam o usuário)
  lib/domain.ts     vocabulário do domínio (gêneros, status, categorias)
  lib/identity.ts   completude da Identidade do Projeto
  lib/story.ts      eventos, capítulos, estruturas de apoio e revisão do plano
  lib/palette.ts    extração de paleta das imagens do moodboard
supabase/migrations esquema do banco, políticas de acesso e buckets
```

## Rodando localmente

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha as chaves do seu projeto Supabase.
3. Aplique as migrações de `supabase/migrations` no projeto (pelo SQL Editor, pela CLI com `supabase db push`, ou pelo MCP).
4. `npm run dev` e abra http://localhost:3000

### Login com Google

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie um "ID do cliente OAuth" do tipo **Aplicativo da Web**.
2. Em "URIs de redirecionamento autorizados", adicione `https://<seu-projeto>.supabase.co/auth/v1/callback`.
3. No painel do Supabase, em **Authentication > Sign In / Providers > Google**, ative o provedor e cole o Client ID e o Client Secret.
4. Em **Authentication > URL Configuration**, defina o Site URL (ex.: `https://baruque.vercel.app`) e adicione `http://localhost:3000/**` às Redirect URLs.

## Segurança e dados

- Todo dado pertence a um projeto. As políticas RLS liberam leitura para membros do projeto e escrita para `owner` e `editor` (tabela `project_members`, já pronta para colaboração).
- Arquivos ficam em buckets privados, em pastas `<project_id>/...`, com as mesmas regras.
- Na interface, dados reais, estimativas e sugestões aparecem com selos diferentes. Nenhuma sugestão altera o planejamento sem aprovação do autor.

## Integrações

| Integração | Situação |
| --- | --- |
| Google Books / Open Library | Ativa (APIs públicas). Defina `GOOGLE_BOOKS_API_KEY` para não depender do limite compartilhado. |
| Pinterest | Links são salvos como referência. Não há acesso a pastas privadas: o autor envia as imagens pelo upload. |
| Amazon | Planejada. Exige conta aprovada no programa de afiliados (Product Advertising API). |
| Google Docs | Ainda não disponível (exige OAuth e a API oficial do Google Drive/Docs). A alternativa ativa é baixar o documento como `.docx` e enviar no módulo Manuscrito. |
| Assistente de IA (Anthropic, `claude-opus-5-5`) | Desligado por decisão de produto (candidato a um plano premium). O código está pronto: o botão do assistente só aparece quando `ANTHROPIC_API_KEY` é configurada no servidor. O assistente lê o contexto do livro e só cria sugestões pendentes (atividade, metas de escrita, item narrativo) que o autor aprova ou recusa. Usa fallback automático do servidor em caso de recusa do modelo. |

## Publicação (Cloudflare Workers)

O app roda na Cloudflare com o adaptador OpenNext (`@opennextjs/cloudflare`).

- `npm run preview`: gera o build da Cloudflare e abre localmente no Wrangler.
- `npm run deploy`: gera o build e publica (precisa estar logado no Wrangler).
- Pelo painel: Workers & Pages › Criar › Importar repositório, com o comando de build `npx opennextjs-cloudflare build` e o de deploy `npx wrangler deploy`.

As variáveis públicas do Supabase estão em `.env.production` (a chave publicável é feita para ir ao navegador; a proteção dos dados vem do RLS). Depois de publicar, adicione o endereço do app em Supabase › Authentication › URL Configuration (Site URL e Redirect URLs `https://SEU-DOMINIO/**`).
