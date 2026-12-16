import { Logo, Mago } from "@/components/logo";
import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-petroleo-900 p-12 text-creme lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(60% 50% at 75% 35%, rgb(229 182 78 / 0.16), transparent 70%), radial-gradient(50% 60% at 10% 100%, rgb(31 108 120 / 0.45), transparent 70%)",
          }}
        />
        <Logo className="relative" />
        <div className="relative max-w-lg">
          <Mago className="mb-8 h-44 text-ouro-400" />
          <h1 className="font-serif text-4xl leading-tight font-medium">
            Todo livro é uma jornada. Ninguém precisa fazê-la sozinho.
          </h1>
          <p className="mt-5 text-creme/75">
            Planeje, organize e acompanhe o seu livro como obra, produto, projeto e manuscrito, tudo no mesmo lugar.
          </p>
        </div>
        <p className="relative text-xs text-creme/50">
          Você continua sendo o autor e quem decide. A Baruque desenha o mapa e caminha junto.
        </p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo tone="dark" className="mb-10 lg:hidden" />
          {children}
          <p className="mt-10 flex gap-4 text-xs text-cinza">
            <Link href="/privacidade" className="hover:underline">Política de privacidade</Link>
            <Link href="/termos" className="hover:underline">Termos de uso</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
