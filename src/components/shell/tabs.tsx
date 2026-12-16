"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ items }: { items: { href: string; label: string; exact?: boolean }[] }) {
  const pathname = usePathname();
  return (
    <nav className="no-print -mx-1 flex gap-1 overflow-x-auto border-b border-salvia-300" aria-label="Seções">
      {items.map((it) => {
        const active = it.exact ? pathname === it.href : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors",
              active ? "border-ouro-400 text-petroleo-900" : "border-transparent text-cinza hover:text-petroleo-800",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
