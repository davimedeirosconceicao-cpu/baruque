"use client";

import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import {
  BookOpenText,
  CalendarRange,
  ChevronDown,
  Gem,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Settings,
  Waypoints,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type P = { id: string; title: string };

export function Sidebar({
  projects,
  fallbackProjectId,
  userName,
  userEmail,
}: {
  projects: P[];
  fallbackProjectId: string | null;
  userName: string;
  userEmail: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const match = pathname.match(/^\/projetos\/([0-9a-f-]{36})/i);
  const currentId = match?.[1] ?? fallbackProjectId;
  const current = projects.find((p) => p.id === currentId) ?? null;

  useEffect(() => {
    if (match?.[1]) document.cookie = `baruque_projeto=${match[1]}; path=/; max-age=31536000; samesite=lax`;
  }, [match]);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const base = current ? `/projetos/${current.id}` : null;
  const items = [
    { label: "Visão geral", href: base ?? "/projetos", icon: LayoutDashboard, active: base != null && pathname === base, needsProject: true },
    { label: "Meus projetos", href: "/projetos", icon: Library, active: pathname === "/projetos" || pathname === "/projetos/novo" },
    { label: "Design de Produto", href: base ? `${base}/design` : "/projetos", icon: Gem, active: !!base && pathname.startsWith(`${base}/design`), needsProject: true },
    { label: "Planejador de Projetos", href: base ? `${base}/planejador` : "/projetos", icon: CalendarRange, active: !!base && pathname.startsWith(`${base}/planejador`), needsProject: true },
    { label: "Eventos e Capítulos", href: base ? `${base}/historia` : "/projetos", icon: Waypoints, active: !!base && pathname.startsWith(`${base}/historia`), needsProject: true },
    { label: "Manuscrito", href: base ? `${base}/manuscrito` : "/projetos", icon: BookOpenText, active: !!base && pathname.startsWith(`${base}/manuscrito`), needsProject: true },
    { label: "Configurações", href: "/configuracoes", icon: Settings, active: pathname.startsWith("/configuracoes") },
  ];

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <Link href="/projetos" aria-label="Baruque, início">
          <Logo />
        </Link>
        <button className="text-creme/70 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
          <X size={20} />
        </button>
      </div>

      <div className="px-3">
        <label className="mb-1.5 block px-2 text-[11px] font-bold uppercase tracking-[0.14em] text-creme/45" htmlFor="project-switch">
          Livro atual
        </label>
        <div className="relative">
          <select
            id="project-switch"
            value={current?.id ?? ""}
            onChange={(e) => {
              const id = e.target.value;
              if (id === "__new") router.push("/projetos/novo");
              else if (id) {
                const rest = match ? pathname.slice(match[0].length) : "";
                const section = rest.split("/")[1];
                router.push(`/projetos/${id}${section ? `/${section}` : ""}`);
              }
            }}
            className="h-11 w-full appearance-none truncate rounded-lg border border-white/10 bg-white/5 pr-9 pl-3 text-sm font-semibold text-creme focus:border-ouro-400 focus:outline-none"
          >
            {projects.length === 0 ? <option value="">Nenhum livro ainda</option> : null}
            {projects.map((p) => (
              <option key={p.id} value={p.id} className="text-tinta">
                {p.title}
              </option>
            ))}
            <option value="__new" className="text-tinta">
              + Novo livro
            </option>
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute top-3.5 right-3 text-creme/60" />
        </div>
      </div>

      <nav className="mt-6 flex-1 px-3" aria-label="Navegação principal">
        <ul className="flex flex-col gap-1">
          {items.map((it) => {
            const disabled = it.needsProject && !current;
            const Icon = it.icon;
            return (
              <li key={it.label}>
                <Link
                  href={it.href}
                  aria-current={it.active ? "page" : undefined}
                  aria-disabled={disabled || undefined}
                  title={disabled ? "Crie ou escolha um livro primeiro" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    it.active ? "bg-ouro-400 text-petroleo-950" : "text-creme/80 hover:bg-white/5 hover:text-creme",
                    disabled && "opacity-45",
                  )}
                >
                  <Icon size={18} strokeWidth={it.active ? 2.4 : 1.8} />
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="m-3 rounded-xl border border-white/10 bg-white/5 p-3">
        <p className="truncate text-sm font-semibold text-creme">{userName}</p>
        <p className="truncate text-xs text-creme/55">{userEmail}</p>
        <form action="/auth/sair" method="post" className="mt-2">
          <button className="flex items-center gap-2 text-xs font-semibold text-creme/70 hover:text-ouro-300">
            <LogOut size={14} /> Sair
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-petroleo-900 px-4 py-3 lg:hidden">
        <Logo />
        <button className="text-creme" onClick={() => setOpen(true)} aria-label="Abrir menu">
          <Menu size={22} />
        </button>
      </header>
      <aside className="sticky top-0 hidden h-screen bg-petroleo-900 lg:block">{nav}</aside>
      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-petroleo-950/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-petroleo-900 shadow-xl">{nav}</aside>
        </div>
      ) : null}
    </>
  );
}
