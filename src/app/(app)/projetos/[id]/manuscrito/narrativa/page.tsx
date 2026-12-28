import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/form";
import { deleteNarrativeItem, importChaptersFromManuscript, saveNarrativeItem } from "@/lib/actions/manuscript";
import { getManuscriptData } from "@/lib/data/manuscript";
import { NARRATIVE_KINDS, type NarrativeKind } from "@/lib/domain";
import type { NarrativeItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BookOpen, Download, Plus, Trash2 } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Organização narrativa" };

const STATUS: Record<NarrativeItem["status"], { label: string; tone: Tone }> = {
  aberto: { label: "Aberto", tone: "neutral" },
  em_andamento: { label: "Em andamento", tone: "info" },
  resolvido: { label: "Resolvido", tone: "success" },
};

const HINTS: Record<NarrativeKind, string> = {
  capitulo: "A ordem e o resumo de cada capítulo.",
  cena: "Cenas soltas ou planejadas, ligadas a um capítulo.",
  personagem: "Quem é, o que quer, o que precisa aprender.",
  local: "Cidades, casas, reinos e paisagens da história.",
  universo: "Regras do mundo, história, fé e cultura.",
  observacao: "Anotações gerais de escrita.",
  pendencia: "Fios soltos que precisam ser resolvidos antes do fim.",
};

export default async function NarrativePage({ params, searchParams }: PageProps<"/projetos/[id]/manuscrito/narrativa">) {
  const { id } = await params;
  const sp = await searchParams;
  const kind = (Object.keys(NARRATIVE_KINDS).includes(String(sp.tipo)) ? sp.tipo : "capitulo") as NarrativeKind;
  const { narrative, latest } = await getManuscriptData(id);
  const items = narrative.filter((n) => n.kind === kind);
  const chapters = narrative.filter((n) => n.kind === "capitulo");
  const base = `/projetos/${id}/manuscrito/narrativa`;

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
      <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Tipos">
        {(Object.entries(NARRATIVE_KINDS) as [NarrativeKind, string][]).map(([k, label]) => {
          const n = narrative.filter((x) => x.kind === k).length;
          return (
            <Link
              key={k}
              href={`${base}?tipo=${k}`}
              aria-current={k === kind ? "page" : undefined}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap",
                k === kind ? "bg-petroleo-900 text-creme" : "text-petroleo-800 hover:bg-salvia",
              )}
            >
              {label}
              <span className={cn("text-xs", k === kind ? "text-ouro-300" : "text-cinza")}>{n}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader
            title={NARRATIVE_KINDS[kind]}
            description={
              kind === "capitulo" ? (
                <>
                  {HINTS.capitulo} É a mesma lista de{" "}
                  <Link href={`/projetos/${id}/historia/capitulos`} className="font-semibold text-petroleo-800 underline">
                    Eventos e Capítulos
                  </Link>
                  .
                </>
              ) : (
                HINTS[kind]
              )
            }
            action={
              kind === "capitulo" && latest?.chapters.length ? (
                <form action={importChaptersFromManuscript}>
                  <input type="hidden" name="project_id" value={id} />
                  <Button size="sm" variant="secondary">
                    <Download size={14} /> Importar do manuscrito ({latest.chapters.length})
                  </Button>
                </form>
              ) : null
            }
          />
          <CardBody>
            <form action={saveNarrativeItem} className="flex flex-col gap-3">
              <input type="hidden" name="project_id" value={id} />
              <input type="hidden" name="kind" value={kind} />
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input name="title" required placeholder={`Novo item em ${NARRATIVE_KINDS[kind].toLowerCase()}`} aria-label="Título" />
                {kind === "cena" && chapters.length ? (
                  <Select name="parent_id" aria-label="Capítulo" className="sm:max-w-56">
                    <option value="">Sem capítulo</option>
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </Select>
                ) : null}
                <Button className="shrink-0">
                  <Plus size={16} /> Adicionar
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        {items.length ? (
          <ul className="flex flex-col gap-3">
            {items.map((it) => (
              <li key={it.id}>
                <Card>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-petroleo-900">{it.title}</p>
                        {it.parent_id ? <p className="text-xs text-cinza">{chapters.find((c) => c.id === it.parent_id)?.title}</p> : null}
                        {it.content ? <p className="mt-0.5 line-clamp-1 text-sm text-cinza group-open:hidden">{it.content}</p> : null}
                      </div>
                      <Badge tone={STATUS[it.status].tone}>{STATUS[it.status].label}</Badge>
                    </summary>
                    <div className="border-t border-salvia px-5 py-4">
                      <form action={saveNarrativeItem} className="flex flex-col gap-3">
                        <input type="hidden" name="project_id" value={id} />
                        <input type="hidden" name="id" value={it.id} />
                        <input type="hidden" name="kind" value={it.kind} />
                        <div className="flex flex-col gap-3 sm:flex-row">
                          <Input name="title" defaultValue={it.title} required aria-label="Título" />
                          <Select name="status" defaultValue={it.status} aria-label="Situação" className="sm:max-w-44">
                            {Object.entries(STATUS).map(([k, s]) => (
                              <option key={k} value={k}>
                                {s.label}
                              </option>
                            ))}
                          </Select>
                          {it.kind === "cena" ? (
                            <Select name="parent_id" defaultValue={it.parent_id ?? ""} aria-label="Capítulo" className="sm:max-w-56">
                              <option value="">Sem capítulo</option>
                              {chapters.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.title}
                                </option>
                              ))}
                            </Select>
                          ) : null}
                        </div>
                        <Textarea name="content" defaultValue={it.content ?? ""} placeholder="Anotações, resumo, detalhes…" rows={4} aria-label="Anotações" />
                        <div className="flex justify-between gap-3">
                          <Button size="sm">Salvar</Button>
                          <Button size="sm" variant="danger" formAction={deleteNarrativeItem}>
                            <Trash2 size={14} /> Excluir
                          </Button>
                        </div>
                      </form>
                    </div>
                  </details>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<BookOpen size={26} />} title={`Nada em ${NARRATIVE_KINDS[kind].toLowerCase()} ainda`}>
            {kind === "capitulo" && latest?.chapters.length
              ? "Importe os capítulos que a Baruque encontrou no manuscrito ou adicione um a um."
              : "Adicione o primeiro item acima."}
          </EmptyState>
        )}
      </div>
    </div>
  );
}
