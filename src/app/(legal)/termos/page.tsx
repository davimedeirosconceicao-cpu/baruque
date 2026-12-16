import { LEGAL } from "@/lib/legal";
import Link from "next/link";

export const metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <>
      <h1>Termos de uso</h1>
      <p className="text-sm text-cinza">Última atualização: {LEGAL.updatedAt}</p>
      <p>Ao criar uma conta ou usar a Baruque, você concorda com estes termos.</p>

      <h2>O serviço</h2>
      <p>
        A Baruque ajuda autores a planejar, organizar e acompanhar livros: identidade do projeto, referências, moodboard,
        planejamento, metas e versões do manuscrito. Sugestões geradas pela Baruque são propostas: nada entra no seu
        planejamento sem a sua aprovação.
      </p>

      <h2>A sua obra é sua</h2>
      <p>
        Todo o conteúdo que você cria ou envia continua sendo seu. Você nos dá apenas a permissão necessária para guardar,
        processar e mostrar esse conteúdo a você e às pessoas que você convidar, com o objetivo de operar o serviço.
      </p>

      <h2>Sua conta</h2>
      <ul>
        <li>Mantenha o seu acesso seguro e não compartilhe a sua senha.</li>
        <li>Você é responsável pelo que envia, inclusive por ter os direitos sobre imagens e textos de terceiros.</li>
        <li>Não use a Baruque para conteúdo ilegal ou para prejudicar outras pessoas ou o serviço.</li>
      </ul>

      <h2>Integrações</h2>
      <p>
        Integrações com serviços de terceiros, como o Google Docs, seguem também os termos desses serviços. Você pode
        desconectá-las a qualquer momento. Veja como tratamos esses dados na{" "}
        <Link href="/privacidade">Política de privacidade</Link>.
      </p>

      <h2>Disponibilidade</h2>
      <p>
        A Baruque está em desenvolvimento e pode mudar, ficar fora do ar ou ter funções removidas. Recomendamos manter cópias
        dos seus manuscritos. O serviço é oferecido como está, nos limites permitidos pela lei.
      </p>

      <h2>Encerramento</h2>
      <p>
        Você pode parar de usar e pedir a exclusão da conta quando quiser. Podemos suspender contas que violem estes termos.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas: <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>. Estes termos seguem as leis do Brasil.
      </p>
    </>
  );
}
