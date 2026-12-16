import { SignInForm } from "@/components/auth/auth-forms";
import { GoogleButton } from "@/components/auth/google-button";
import Link from "next/link";

export const metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const next = typeof sp.proximo === "string" && sp.proximo.startsWith("/") ? sp.proximo : "/projetos";
  const authError = typeof sp.erro === "string";
  return (
    <div>
      <h1 className="text-2xl font-bold text-petroleo-900">Bem-vindo de volta</h1>
      <p className="mt-1 text-sm text-cinza">Entre para continuar a jornada dos seus livros.</p>
      {authError ? (
        <p role="alert" className="mt-4 rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">
          Não foi possível concluir o login. Tente novamente.
        </p>
      ) : null}
      <div className="mt-8">
        <GoogleButton next={next} />
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-cinza">
        <span className="h-px flex-1 bg-salvia-300" /> ou com e-mail <span className="h-px flex-1 bg-salvia-300" />
      </div>
      <SignInForm next={next} />
      <p className="mt-6 text-center text-sm text-cinza">
        Ainda não tem conta?{" "}
        <Link href="/cadastrar" className="font-semibold text-petroleo-800 underline-offset-4 hover:underline">
          Criar conta
        </Link>
      </p>
    </div>
  );
}
