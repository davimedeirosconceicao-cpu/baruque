"use client";

import { addReference } from "@/lib/actions/design";
import type { AmazonLookup } from "@/lib/books/amazon";
import { parsePrice } from "@/lib/books/price";
import { Check, Info, Link2, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "../ui/button";
import { Field, Input, Textarea } from "../ui/form";
import { Cover } from "./cover";

type Draft = {
  title: string;
  creator: string;
  year: string;
  publisher: string;
  isbn: string;
  description: string;
  cover_url: string;
  price: string;
};

const empty: Draft = { title: "", creator: "", year: "", publisher: "", isbn: "", description: "", cover_url: "", price: "" };

export function AmazonImport({ projectId }: { projectId: string }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookup, setLookup] = useState<AmazonLookup | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  async function fetchLink(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setLookup(null);
    setSaved(false);
    try {
      const r = await fetch(`/api/livros/amazon?url=${encodeURIComponent(url.trim())}`);
      const json = await r.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      const l = json as AmazonLookup;
      setLookup(l);
      const b = l.book;
      setDraft({
        title: b?.title ?? l.link.slugTitle ?? "",
        creator: b?.authors.join(", ") ?? "",
        year: b?.year ?? "",
        publisher: b?.publisher ?? "",
        isbn: (l.match === "isbn" ? l.link.isbn13 : b?.isbn) ?? "",
        description: b?.description ?? "",
        cover_url: b?.cover_url ?? "",
        price: "",
      });
    } catch {
      setError("Não foi possível consultar agora. Tente de novo em instantes.");
    } finally {
      setLoading(false);
    }
  }

  function save() {
    if (!lookup || !draft.title.trim()) return;
    start(async () => {
      const res = await addReference({
        project_id: projectId,
        kind: "book",
        title: draft.title.trim(),
        creator: draft.creator.trim() || null,
        year: draft.year.trim() || null,
        publisher: draft.publisher.trim() || null,
        isbn: draft.isbn.trim() || null,
        description: draft.description.trim() || null,
        cover_url: draft.cover_url.trim() || null,
        url: lookup.link.canonical,
        price: parsePrice(draft.price),
        source: "amazon",
        external_id: lookup.link.asin,
      });
      if (res.error) setError(res.error);
      else {
        setSaved(true);
        setUrl("");
        setLookup(null);
        setDraft(empty);
      }
    });
  }

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div>
      <form onSubmit={fetchLink} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Cole o link do livro na Amazon (amazon.com.br/.../dp/...)"
          aria-label="Link da Amazon"
          inputMode="url"
        />
        <Button type="submit" disabled={loading} className="shrink-0">
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />} Buscar dados
        </Button>
      </form>
      <p className="mt-2 flex gap-1.5 text-xs text-cinza">
        <Info size={14} className="mt-px shrink-0" />
        <span>
          A Baruque lê o código do livro no link e busca título, autor, sinopse e capa no Google Books e na Open Library. O preço
          você confere na Amazon e informa aqui, porque a Amazon não permite que outros sites copiem dados das páginas dela.
        </span>
      </p>

      {error ? <p className="mt-4 rounded-lg bg-alerta/10 px-3 py-2 text-sm text-alerta">{error}</p> : null}
      {saved ? (
        <p className="mt-4 flex items-center gap-1.5 rounded-lg bg-sucesso/10 px-3 py-2 text-sm text-sucesso">
          <Check size={16} /> Referência adicionada.
        </p>
      ) : null}

      {lookup ? (
        <div className="mt-5 rounded-xl border border-salvia-200 bg-white p-4">
          <p className="mb-3 text-xs text-cinza-700">
            {lookup.match === "isbn"
              ? `Encontrado pelo ISBN ${lookup.link.isbn13} (${({ open_library: "Open Library", brasil_api: "BrasilAPI / CBL", google_books: "Google Books" } as const)[lookup.book?.source ?? "google_books"]}). Confira e ajuste o que precisar.`
              : lookup.match === "titulo"
                ? "Este link não traz ISBN (pode ser um e-book Kindle). Encontramos um livro com título parecido: confira com atenção antes de salvar."
                : "Não encontramos esse livro nos catálogos públicos. Preencha os dados abaixo; o link da Amazon será salvo junto."}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="h-36 w-24 shrink-0 overflow-hidden rounded bg-salvia">
              <Cover src={draft.cover_url || null} alt={draft.title ? `Capa de ${draft.title}` : ""} className="h-full w-full" />
            </div>
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Field label="Título" htmlFor="amz-title" className="sm:col-span-2">
                <Input id="amz-title" value={draft.title} onChange={set("title")} required />
              </Field>
              <Field label="Autor" htmlFor="amz-creator">
                <Input id="amz-creator" value={draft.creator} onChange={set("creator")} />
              </Field>
              <Field label="Preço na Amazon (R$)" htmlFor="amz-price" hint="Opcional. Informado por você.">
                <Input id="amz-price" value={draft.price} onChange={set("price")} inputMode="decimal" placeholder="Ex.: 49,90" />
              </Field>
              <Field label="Editora" htmlFor="amz-publisher">
                <Input id="amz-publisher" value={draft.publisher} onChange={set("publisher")} />
              </Field>
              <Field label="Ano" htmlFor="amz-year">
                <Input id="amz-year" value={draft.year} onChange={set("year")} />
              </Field>
              <Field label="Sinopse" htmlFor="amz-desc" className="sm:col-span-2">
                <Textarea id="amz-desc" value={draft.description} onChange={set("description")} rows={4} />
              </Field>
              <Field label="Link da capa" htmlFor="amz-cover" className="sm:col-span-2">
                <Input id="amz-cover" value={draft.cover_url} onChange={set("cover_url")} placeholder="https://" />
              </Field>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setLookup(null)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={pending || !draft.title.trim()}>
              {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Salvar referência
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
