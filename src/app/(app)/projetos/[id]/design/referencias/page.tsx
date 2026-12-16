import { AmazonImport } from "@/components/design/amazon-import";
import { BookSearch } from "@/components/design/book-search";
import { Cover } from "@/components/design/cover";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { addManualReference, deleteReference, updateReferenceNotes } from "@/lib/actions/design";
import { formatPrice } from "@/lib/books/price";
import { REFERENCE_KINDS } from "@/lib/domain";
import { requireUser } from "@/lib/supabase/server";
import type { LiteraryReference } from "@/lib/types";
import { BookImage, ExternalLink, Film, Link2, Trash2, User } from "lucide-react";

export const metadata = { title: "Referências" };

const icons = { book: BookImage, author: User, film: Film, other: BookImage, link: Link2 };

export default async function ReferencesPage({ params }: PageProps<"/projetos/[id]/design/referencias">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("literary_references").select("*").eq("project_id", id).order("created_at");
  const refs = (data ?? []) as LiteraryReference[];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Importar da Amazon" description="Cole o link de um livro na Amazon para trazer título, autor, sinopse e capa." />
          <CardBody>
            <AmazonImport projectId={id} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Pesquisar livros" description="Busque por título ou autor e adicione às referências do projeto." />
          <CardBody>
            <BookSearch projectId={id} existing={refs.map((r) => r.external_id).filter(Boolean) as string[]} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={`Referências do projeto (${refs.length})`} description="Livros, autores, filmes e links que inspiram esta obra." />
          <CardBody>
            {refs.length === 0 ? (
              <EmptyState title="Nenhuma referência ainda">
                Livros comparáveis ajudam a definir o público, o tom e o posicionamento do seu livro.
              </EmptyState>
            ) : (
              <ul className="flex flex-col divide-y divide-salvia">
                {refs.map((r) => {
                  const Icon = icons[r.kind];
                  return (
                    <li key={r.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                      <div className="h-20 w-14 shrink-0 overflow-hidden rounded bg-salvia">
                        {r.cover_url ? (
                          <Cover src={r.cover_url} alt="" className="h-full w-full" />
                        ) : (
                          <div className="grid h-full place-items-center text-cinza">
                            <Icon size={18} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold tracking-wide text-ouro-500 uppercase">{REFERENCE_KINDS[r.kind]}</p>
                        <p className="font-semibold text-petroleo-900">{r.title}</p>
                        <p className="text-sm text-cinza-700">
                          {[r.creator, r.year, r.publisher].filter(Boolean).join(" · ")}
                        </p>
                        {r.price != null ? (
                          <p className="mt-0.5 text-sm font-semibold text-petroleo-800">
                            {formatPrice(r.price)} <span className="text-xs font-normal text-cinza">na Amazon, informado por você</span>
                          </p>
                        ) : null}
                        {r.description ? <p className="mt-1 line-clamp-3 text-sm text-cinza-700">{r.description}</p> : null}
                        {r.url ? (
                          <a href={r.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-petroleo-700 hover:underline">
                            {r.source === "amazon" ? "Ver na Amazon" : "Abrir link"} <ExternalLink size={12} />
                          </a>
                        ) : null}
                        <form action={updateReferenceNotes} className="mt-2 flex gap-2">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="project_id" value={id} />
                          <Input name="notes" defaultValue={r.notes ?? ""} placeholder="Por que esta referência importa?" className="h-8 text-xs" />
                          {r.source === "amazon" ? (
                            <Input
                              name="price"
                              defaultValue={r.price != null ? String(r.price).replace(".", ",") : ""}
                              placeholder="Preço R$"
                              aria-label="Preço na Amazon"
                              inputMode="decimal"
                              className="h-8 w-24 text-xs"
                            />
                          ) : null}
                          <Button size="sm" variant="ghost">
                            Salvar
                          </Button>
                        </form>
                      </div>
                      <form action={deleteReference}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="project_id" value={id} />
                        <Button size="icon" variant="ghost" aria-label={`Remover ${r.title}`}>
                          <Trash2 size={16} />
                        </Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="self-start">
        <CardHeader title="Adicionar manualmente" description="Para autores, filmes, obras ou links que não estão nos catálogos." />
        <CardBody>
          <form action={addManualReference} className="flex flex-col gap-4">
            <input type="hidden" name="project_id" value={id} />
            <Field label="Tipo" htmlFor="kind">
              <Select id="kind" name="kind" defaultValue="book">
                {Object.entries(REFERENCE_KINDS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Título ou nome" htmlFor="ref-title">
              <Input id="ref-title" name="title" required />
            </Field>
            <Field label="Autor, diretor ou criador" htmlFor="creator">
              <Input id="creator" name="creator" />
            </Field>
            <Field label="Link" htmlFor="url">
              <Input id="url" name="url" type="url" placeholder="https://" />
            </Field>
            <Field label="Observações" htmlFor="ref-notes">
              <Textarea id="ref-notes" name="notes" rows={3} />
            </Field>
            <Button type="submit">Adicionar referência</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
