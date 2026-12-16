import { Logo } from "@/components/logo";
import Link from "next/link";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen bg-creme">
      <header className="bg-petroleo-900 px-6 py-5">
        <div className="mx-auto max-w-3xl">
          <Link href="/entrar" aria-label="Baruque">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <article className="legal flex flex-col gap-4 text-[15px] leading-relaxed text-tinta [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:text-petroleo-900 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-petroleo-900 [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-petroleo-700 [&_a]:underline">
          {children}
        </article>
        <nav className="mt-12 flex gap-4 border-t border-salvia-300 pt-6 text-sm text-cinza-700">
          <Link href="/privacidade">Política de privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
          <Link href="/entrar">Entrar na Baruque</Link>
        </nav>
      </main>
    </div>
  );
}
