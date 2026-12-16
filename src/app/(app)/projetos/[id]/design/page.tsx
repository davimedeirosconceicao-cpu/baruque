import { describeAudience } from "@/lib/audiences";
import { TRIM_SIZES } from "@/lib/trim-sizes";
import { PrintButton } from "@/components/design/print-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, Eyebrow } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { getProject } from "@/lib/data/projects";
import { MEASURE_UNITS, MOOD_CATEGORIES, PROJECT_STAGES, REFERENCE_KINDS } from "@/lib/domain";
import { identityChecks, identityScore } from "@/lib/identity";
import { requireUser } from "@/lib/supabase/server";
import type { LiteraryReference, MoodboardItem } from "@/lib/types";
import { formatCurrency, formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { CircleAlert, CircleCheck, PenLine } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "Identidade do Projeto" };

function Row({ label, value }: { label: string; value: ReactNode }) {
  const empty = value == null || value === "" || value === "—";
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
      <dt className="text-sm font-semibold text-cinza-700">{label}</dt>
      <dd className={empty ? "text-sm text-cinza/70 italic" : "text-sm whitespace-pre-line text-tinta"}>
        {empty ? "Não informado" : value}
      </dd>
    </div>
  );
}

export default async function IdentityPage({ params, searchParams }: PageProps<"/projetos/[id]/design">) {
  const { id } = await params;
  const sp = await searchParams;
  const p = await getProject(id);
  const { supabase } = await requireUser();
  const [{ data: refsData }, { data: moodData }] = await Promise.all([
    supabase.from("literary_references").select("*").eq("project_id", id).order("created_at"),
    supabase.from("moodboard_items").select("*").eq("project_id", id).order("position"),
  ]);
  const refs = (refsData ?? []) as LiteraryReference[];
  const mood = (moodData ?? []) as MoodboardItem[];
  const checks = identityChecks(p, refs, mood);
  const score = identityScore(checks);
  const missing = checks.filter((c) => !c.ok);
  const vi = p.visual_identity ?? {};

  const sizes = [
    p.est_words ? `${formatNumber(p.est_words)} palavras` : null,
    p.est_pages ? `${formatNumber(p.est_pages)} páginas` : null,
    p.est_chars ? `${formatNumber(p.est_chars)} caracteres` : null,
  ].filter(Boolean);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-6">
        {sp.concluido ? (
          <div role="status" className="no-print rounded-xl border border-ouro-300 bg-ouro-50 p-4 text-sm text-petroleo-900">
            <p className="font-semibold">Cadastro inicial concluído.</p>
            <p className="mt-1 text-cinza-700">
              Próximo passo: acrescente referências e o moodboard. Depois, no Planejador, a Baruque sugere um planejamento inicial
              com base nesta identidade.
            </p>
          </div>
        ) : null}

        <Card className="overflow-hidden">
          <div className="relative bg-petroleo-900 px-6 py-8 text-creme md:px-8">
            {vi.palette?.length ? (
              <div className="absolute inset-x-0 bottom-0 flex h-1.5">
                {vi.palette.map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </div>
            ) : null}
            <Eyebrow className="text-ouro-300">Identidade do Projeto</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl font-semibold md:text-4xl">{p.title}</h2>
            {p.subtitle ? <p className="mt-1 text-lg text-creme/80">{p.subtitle}</p> : null}
            <p className="mt-4 text-sm text-creme/70">
              {[p.author_name, p.series].filter(Boolean).join(" · ") || "Autor e série não informados"}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[p.genre, p.subgenre, p.age_range, PROJECT_STAGES[p.current_stage]].filter(Boolean).map((t) => (
                <Badge key={t} tone="dark" className="bg-white/10 text-creme">
                  {t}
                </Badge>
              ))}
            </div>
          </div>

          <CardBody className="divide-y divide-salvia px-6 md:px-8">
            <section className="pb-4">
              <h3 className="pt-2 pb-1 text-sm font-bold tracking-wide text-ouro-500 uppercase">Obra literária</h3>
              <dl className="divide-y divide-salvia/70">
                <Row label="Premissa" value={p.premise} />
                <Row label="Sinopse preliminar" value={p.synopsis} />
                <Row label="Tema central" value={p.central_theme} />
                <Row label="Mensagem principal" value={p.core_message} />
                <Row label="Experiência do leitor" value={p.reader_experience} />
                <Row label="Como deve soar" value={p.voice_tone} />
                <Row label="Emoções" value={p.emotions} />
                <Row label="Atmosfera narrativa" value={p.atmosphere} />
              </dl>
            </section>
            <section className="py-4">
              <h3 className="pt-2 pb-1 text-sm font-bold tracking-wide text-ouro-500 uppercase">Produto</h3>
              <dl className="divide-y divide-salvia/70">
                <Row label="Gênero literário" value={p.genre} />
                <Row label="Subgênero" value={p.subgenre} />
                <Row label="Classificação bibliográfica" value={p.bibliographic_class} />
                <Row
                  label="Públicos"
                  value={
                    p.audiences?.length
                      ? p.audiences.map((a) => describeAudience(a)).join("\n")
                      : [p.target_audience, p.age_range].filter(Boolean).join(" · ")
                  }
                />
                <Row label="Idioma" value={p.language} />
                <Row label="Formato pretendido" value={p.intended_format} />
                <Row label="Dimensão do livro" value={TRIM_SIZES.find((t) => t.key === p.trim_size)?.label ?? p.trim_size} />
                <Row label="Extensão estimada" value={sizes.join(" · ")} />
                <Row
                  label="Meta de extensão"
                  value={
                    p.goal_min || p.goal_max
                      ? `${p.goal_min ? formatNumber(p.goal_min) : "?"} a ${p.goal_max ? formatNumber(p.goal_max) : "?"} ${MEASURE_UNITS[p.measure_unit].toLowerCase()}`
                      : null
                  }
                />
              </dl>
            </section>
            <section className="py-4">
              <h3 className="pt-2 pb-1 text-sm font-bold tracking-wide text-ouro-500 uppercase">Projeto</h3>
              <dl className="divide-y divide-salvia/70">
                <Row label="Estágio atual" value={PROJECT_STAGES[p.current_stage]} />
                <Row label="Prazo desejado" value={p.target_date ? formatDate(p.target_date) : null} />
                <Row label="Disponibilidade" value={p.weekly_hours ? `${p.weekly_hours} h por semana` : null} />
                <Row label="Orçamento" value={p.budget_total ? formatCurrency(p.budget_total) : null} />
                <Row label="Recursos disponíveis" value={p.available_resources} />
              </dl>
            </section>
            <section className="py-4">
              <h3 className="pt-2 pb-1 text-sm font-bold tracking-wide text-ouro-500 uppercase">Identidade visual</h3>
              {vi.palette?.length ? (
                <div className="my-3 flex flex-wrap gap-2">
                  {vi.palette.map((c) => (
                    <span key={c} className="flex items-center gap-2 rounded-full border border-salvia-200 py-1 pr-3 pl-1 text-xs">
                      <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: c }} />
                      {c.toUpperCase()}
                    </span>
                  ))}
                </div>
              ) : null}
              <dl className="divide-y divide-salvia/70">
                <Row label={MOOD_CATEGORIES.atmosfera} value={vi.atmosphere} />
                <Row label={MOOD_CATEGORIES.cenarios} value={vi.scenarios} />
                <Row label={MOOD_CATEGORIES.arquitetura} value={vi.architecture} />
                <Row label={MOOD_CATEGORIES.vestuario} value={vi.clothing} />
                <Row label={MOOD_CATEGORIES.simbolos} value={vi.symbols} />
                <Row label={MOOD_CATEGORIES.estilo} value={vi.art_style} />
                <Row label={MOOD_CATEGORIES.referencias} value={vi.aesthetic_refs} />
              </dl>
            </section>
            <section className="pt-4">
              <h3 className="pt-2 pb-2 text-sm font-bold tracking-wide text-ouro-500 uppercase">Referências ({refs.length})</h3>
              {refs.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {refs.map((r) => (
                    <li key={r.id} className="rounded-lg bg-creme px-3 py-2 text-sm">
                      <span className="text-xs font-semibold text-cinza">{REFERENCE_KINDS[r.kind]}</span>
                      <p className="font-semibold text-petroleo-900">{r.title}</p>
                      {r.creator ? <p className="text-cinza-700">{r.creator}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-cinza/70 italic">Nenhuma referência cadastrada.</p>
              )}
            </section>
          </CardBody>
        </Card>
      </div>

      <aside className="no-print flex flex-col gap-6">
        <Card>
          <CardHeader title="Completude da identidade" description="Quanto do essencial já está definido." />
          <CardBody>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold text-petroleo-900">{formatPercent(score)}</span>
              <span className="text-xs text-cinza">
                {checks.length - missing.length} de {checks.length} itens
              </span>
            </div>
            <ProgressBar value={score} className="mt-3" label="Completude da identidade" />
            <ul className="mt-5 flex flex-col gap-2">
              {checks.map((c) => (
                <li key={c.key}>
                  <Link href={c.href ?? "#"} className="flex items-start gap-2 text-sm hover:underline">
                    {c.ok ? (
                      <CircleCheck size={16} className="mt-0.5 shrink-0 text-sucesso" />
                    ) : (
                      <CircleAlert size={16} className="mt-0.5 shrink-0 text-alerta" />
                    )}
                    <span className={c.ok ? "text-cinza" : "font-medium text-tinta"}>{c.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <div className="flex flex-col gap-2">
          <ButtonLink href={`/projetos/${id}/design/briefing`} variant="secondary" className="justify-center">
            <PenLine size={16} /> Editar briefing
          </ButtonLink>
          <PrintButton />
        </div>
      </aside>
    </div>
  );
}
