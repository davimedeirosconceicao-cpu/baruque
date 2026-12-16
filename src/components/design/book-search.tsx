"use client";

import { addReference } from "@/lib/actions/design";
import type { BookResult } from "@/lib/books/search";
import { BookImage, Check, Loader2, Plus, Search } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "../ui/button";
import { Input, Select } from "../ui/form";

export function BookSearch({ projectId, existing }: { projectId: string; existing: string[] }) {
  const [q, setQ] = useState("");
  const [by, setBy] = useState<"titulo" | "autor">("titulo");
  const [results, setResults] = useState<BookResult[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set(existing));
  const [pending, start] = useTransition();

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/livros?q=${encodeURIComponent(q)}&por=${by}`);
      const json = await r.json();
      setResults(json.results ?? []);
      setErrors(json.errors ?? []);
    } catch {
      setErrors(["Não foi possível buscar agora."]);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function add(b: BookResult) {
    start(async () => {
      const res = await addReference({
        project_id: projectId,
        kind: "book",
        title: b.title,
        creator: b.authors.join(", ") || null,
        year: b.year,
        url: b.url,
        cover_url: b.cover_url,
        isbn: b.isbn,
        publisher: b.publisher,
        description: b.description,
        source: b.source,
        external_id: b.external_id,
      });
      if (!res.error) setAdded((s) => new Set(s).add(b.external_id));
    });
  }

  return (
    <div>
      <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
        <Select value={by} onChange={(e) => setBy(e.target.value as "titulo" | "autor")} className="sm:w-36" aria-label="Buscar por">
          <option value="titulo">Por título</option>
          <option value="autor">Por autor</option>
        </Select>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={by === "titulo" ? "Ex.: As Crônicas de Nárnia" : "Ex.: C. S. Lewis"}
          aria-label="Termo de busca"
        />
        <Button type="submit" disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Buscar
        </Button>
      </form>
      <p className="mt-2 text-xs text-cinza">
        Dados bibliográficos e capas vêm do Google Books e da Open Library. Integração com o catálogo da Amazon: prevista para uma
        versão futura.
      </p>

      {errors.length && results?.length === 0 ? (
        <p className="mt-4 rounded-lg bg-alerta/10 px-3 py-2 text-sm text-alerta">
          A busca não retornou resultados agora ({errors.join("; ")}). Você pode cadastrar a referência manualmente abaixo.
        </p>
      ) : null}
      {results && results.length === 0 && !errors.length ? (
        <p className="mt-4 text-sm text-cinza">Nenhum livro encontrado. Tente outro termo ou cadastre manualmente.</p>
      ) : null}

      {results?.length ? (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {results.map((b) => {
            const isAdded = added.has(b.external_id);
            return (
              <li key={`${b.source}-${b.external_id}`} className="flex gap-3 rounded-xl border border-salvia-200 bg-white p-3">
                <div className="h-24 w-16 shrink-0 overflow-hidden rounded bg-salvia">
                  {b.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.cover_url} alt={`Capa de ${b.title}`} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="grid h-full place-items-center text-cinza">
                      <BookImage size={20} />
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 text-sm font-semibold text-petroleo-900">{b.title}</p>
                  <p className="truncate text-xs text-cinza-700">{b.authors.join(", ") || "Autor desconhecido"}</p>
                  <p className="text-xs text-cinza">
                    {[b.year, b.publisher, b.isbn ? `ISBN ${b.isbn}` : null].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-cinza/80">{b.source === "google_books" ? "Google Books" : "Open Library"}</p>
                  <div className="mt-auto pt-2">
                    <Button size="sm" variant={isAdded ? "ghost" : "secondary"} disabled={isAdded || pending} onClick={() => add(b)}>
                      {isAdded ? (
                        <>
                          <Check size={14} /> Adicionado
                        </>
                      ) : (
                        <>
                          <Plus size={14} /> Adicionar às referências
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
