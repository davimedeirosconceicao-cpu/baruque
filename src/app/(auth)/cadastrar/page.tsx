import { SignUpForm } from "@/components/auth/auth-forms";
import { GoogleButton } from "@/components/auth/google-button";
import Link from "next/link";

export const metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-petroleo-900">Comece a jornada do seu livro</h1>
      <p className="mt-1 text-sm text-cinza">Crie sua conta gratuita na Baruque.</p>
      <div className="mt-8">
        <GoogleButton />
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-cinza">
        <span className="h-px flex-1 bg-salvia-300" /> ou com e-mail <span className="h-px flex-1 bg-salvia-300" />
      </div>
      <SignUpForm />
      <p className="mt-6 text-center text-sm text-cinza">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-semibold text-petroleo-800 underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
