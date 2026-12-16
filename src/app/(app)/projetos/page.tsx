import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { archiveProject } from "@/lib/actions/projects";
import { listProjects } from "@/lib/data/projects";
import { PROJECT_STAGES } from "@/lib/domain";
import { formatDate } from "@/lib/utils";
import { Archive, ArchiveRestore, BookPlus, Feather } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Meus projetos" };

export default async function ProjectsPage() {
  const projects = await listProjects();
  const active = projects.filter((p) => !p.archived_at);
  const archived = projects.filter((p) => p.archived_at);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Meus projetos"
        title="Seus livros"
        description="Cada livro é um projeto independente, com identidade, cronograma, manuscrito e histórico próprios."
        actions={
          <ButtonLink href="/projetos/novo" variant="gold">
            <BookPlus size={18} /> Novo livro
          </ButtonLink>
        }
      />

      <div className="mt-8">
        {active.length === 0 ? (
          <EmptyState
            icon={<Feather size={28} />}
            title="Nenhum livro por aqui ainda"
            action={
              <ButtonLink href="/projetos/novo" variant="primary">
                Começar meu primeiro livro
              </ButtonLink>
            }
          >
            Comece pelo Design de Produto: em poucos passos você define a identidade do livro, e a Baruque monta com você o
            planejamento.
          </EmptyState>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {active.map((p) => {
              const palette = p.visual_identity?.palette?.slice(0, 5) ?? [];
              return (
                <li key={p.id} className="group relative">
                  <Link
                    href={`/projetos/${p.id}`}
                    className="flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-salvia-200 bg-white shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-ouro-300"
                  >
                    <div className="relative h-24 bg-petroleo-900">
                      {palette.length ? (
                        <div className="absolute inset-0 flex">
                          {palette.map((c) => (
                            <span key={c} className="flex-1" style={{ background: c }} />
                          ))}
                        </div>
                      ) : (
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "radial-gradient(80% 120% at 85% 0%, rgb(229 182 78 / 0.35), transparent 60%), linear-gradient(135deg, #092c33, #0d414a)",
                          }}
                        />
                      )}
                      <Badge tone="dark" className="absolute bottom-3 left-4 bg-petroleo-950/70 backdrop-blur">
                        {PROJECT_STAGES[p.current_stage]}
                      </Badge>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="font-serif text-xl font-semibold text-petroleo-900">{p.title}</h2>
                      {p.subtitle ? <p className="text-sm text-cinza">{p.subtitle}</p> : null}
                      <p className="mt-3 text-sm text-cinza-700">
                        {[p.genre, p.subgenre].filter(Boolean).join(" · ") || "Gênero ainda não definido"}
                      </p>
                      <p className="mt-auto pt-4 text-xs text-cinza">Atualizado em {formatDate(p.updated_at)}</p>
                    </div>
                  </Link>
                  <form action={archiveProject} className="absolute top-3 right-3">
                    <input type="hidden" name="project_id" value={p.id} />
                    <button
                      className="rounded-md bg-petroleo-950/50 p-1.5 text-creme opacity-0 backdrop-blur transition group-hover:opacity-100 focus:opacity-100"
                      title="Arquivar livro"
                      aria-label={`Arquivar ${p.title}`}
                    >
                      <Archive size={15} />
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {archived.length ? (
        <details className="mt-10">
          <summary className="cursor-pointer text-sm font-semibold text-cinza">Arquivados ({archived.length})</summary>
          <ul className="mt-3 divide-y divide-salvia rounded-xl border border-salvia-200 bg-white">
            {archived.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{p.title}</span>
                <form action={archiveProject}>
                  <input type="hidden" name="project_id" value={p.id} />
                  <input type="hidden" name="restore" value="1" />
                  <button className="inline-flex items-center gap-1.5 font-semibold text-petroleo-700 hover:underline">
                    <ArchiveRestore size={15} /> Restaurar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </PageContainer>
  );
}
