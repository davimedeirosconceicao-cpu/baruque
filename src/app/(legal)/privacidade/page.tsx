import { LEGAL } from "@/lib/legal";

export const metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <>
      <h1>Política de privacidade</h1>
      <p className="text-sm text-cinza">Última atualização: {LEGAL.updatedAt}</p>
      <p>
        A Baruque é uma plataforma para autores planejarem e acompanharem os seus livros. Esta política explica quais dados
        usamos, para quê, com quem eles são tratados e como você pode pedir a exclusão. Ela segue a Lei Geral de Proteção
        de Dados (Lei 13.709/2018).
      </p>

      <h2>Dados que guardamos</h2>
      <ul>
        <li>Conta: nome, e-mail e foto do perfil, informados por você ou pelo login com o Google.</li>
        <li>
          Conteúdo dos seus livros: cadastro do projeto, públicos, referências, moodboard, planejamento, metas e versões do
          manuscrito que você envia ou sincroniza.
        </li>
        <li>Registros técnicos mínimos para manter o serviço seguro, como data de acesso e erros.</li>
      </ul>
      <p>Não vendemos dados, não exibimos anúncios e não usamos o conteúdo dos seus livros para treinar modelos de IA.</p>

      <h2>Google Docs e Google Drive</h2>
      <p>
        Quando você conecta um documento do Google Docs, a Baruque pede apenas a permissão <code>drive.file</code>. Com ela,
        a Baruque só enxerga os arquivos que você escolhe na janela do Google, e nenhum outro arquivo do seu Drive. O
        documento escolhido é exportado em formato .docx e guardado como uma versão do seu manuscrito, para contar
        palavras, comparar versões e acompanhar metas. A permissão fica no seu navegador durante a sessão e não é
        guardada nos nossos servidores.
      </p>
      <p>
        O uso e a transferência das informações recebidas das APIs do Google seguem a{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
          Política de dados do usuário dos serviços de API do Google
        </a>
        , incluindo os requisitos de uso limitado. Os dados do Google são usados só para mostrar e acompanhar o seu
        manuscrito dentro da Baruque. Não são vendidos, não são usados para publicidade e não são lidos por pessoas, a menos
        que você peça suporte e autorize, ou que a lei exija.
      </p>
      <p>
        Você pode desconectar o documento na própria Baruque e revogar o acesso a qualquer momento em{" "}
        <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
          myaccount.google.com/permissions
        </a>
        .
      </p>

      <h2>Busca de livros de referência</h2>
      <p>
        Ao colar um link da Amazon ou buscar um livro, a Baruque envia apenas o ISBN ou o título para catálogos públicos
        (Google Books, Open Library e BrasilAPI). A Baruque não lê páginas da Amazon e não envia dados seus a esses serviços.
      </p>

      <h2>Onde os dados ficam</h2>
      <ul>
        <li>Banco de dados e arquivos: Supabase, em servidores em São Paulo (Brasil).</li>
        <li>Hospedagem do site: Cloudflare.</li>
        <li>Login com Google: Google, quando você escolhe essa forma de entrar.</li>
      </ul>
      <p>Esses fornecedores tratam os dados apenas para operar o serviço.</p>

      <h2>Quem pode ver os seus livros</h2>
      <p>
        Cada livro é visível só para você e para as pessoas que você convidar para o projeto. O acesso é controlado no banco de
        dados, projeto a projeto.
      </p>

      <h2>Seus direitos e exclusão</h2>
      <p>
        Você pode acessar, corrigir e excluir os seus dados. Excluir um projeto apaga o conteúdo dele. Para excluir a conta
        inteira ou tirar dúvidas, escreva para <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>. Atendemos em até 15
        dias.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>Quando esta política mudar, a data no topo será atualizada e avisaremos dentro da Baruque se a mudança for relevante.</p>
    </>
  );
}
