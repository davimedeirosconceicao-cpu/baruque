import { Recommendations } from "@/components/manuscript/recommendations";
import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Badge, DataBadge, type Tone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { getManuscriptData } from "@/lib/data/manuscript";
import { getPlannerData } from "@/lib/data/planner";
import { getProject } from "@/lib/data/projects";
import { diffDays, todayISO } from "@/lib/dates";
import { PROJECT_STAGES } from "@/lib/domain";
import { identityChecks, identityScore } from "@/lib/identity";
import { analyzeProgress } from "@/lib/manuscript/progress";
import { isLate, recalculateDates } from "@/lib/planner";
import { requireUser } from "@/lib/supabase/server";
import { formatCurrency, formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { AlertTriangle, ArrowRight, CalendarClock, CircleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const MS_STATUS: Record<string, { label: string; tone: Tone }> = {
  sem_meta: { label: "Sem meta", tone: "neutral" },
  sem_dados: { label: "Sem manuscrito", tone: "neutral" },
  concluido: { label: "Meta atingida", tone: "success" },
  adiantado: { label: "Adiantado", tone: "success" },
  no_ritmo: { label: "No ritmo", tone: "info" },
  atrasado: { label: "Abaixo do planejado", tone: "warning" },
};

const evDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export default async function OverviewPage({ params }: PageProps<"/projetos/[id]">) {
  const { id } = await params;
  const today = todayISO();
  const { supabase } = await requireUser();
  const [p, plan, ms, { data: refs }, { data: mood }, { data: events }] = await Promise.all([
    getProject(id),
    getPlannerData(id),
    getManuscriptData(id),
    supabase.from("literary_references").select("id").eq("project_id", id),
    supabase.from("moodboard_items").select("id").eq("project_id", id),
    supabase.from("project_events").select("id, summary, created_at").eq("project_id", id).order("created_at", { ascending: false }).limit(6),
  ]);
  const checks = identityChecks(p, refs ?? [], mood ?? []);
  const score = identityScore(checks);
  const missing = checks.filter((c) => !c.ok).slice(0, 4);

  // Planejamento: avanço ponderado pela duração de cada atividade
  const active = plan.activities.filter((a) => a.status !== "cancelada");
  const weight = (a: (typeof active)[number]) => Math.max(1, a.duration_days ?? 1);
  const totalW = active.reduce((s, a) => s + weight(a), 0);
  const planProgress = totalW ? active.reduce((s, a) => s + weight(a) * (a.status === "concluida" ? 100 : a.percent_complete), 0) / (totalW * 100) : null;
  const late = active.filter((a) => isLate(a, today));
  const next = active
    .filter((a) => a.status !== "concluida" && a.start_date)
    .sort((a, b) => (a.start_date! < b.start_date! ? -1 : 1))
    .slice(0, 5);
  const planEnd = active.map((a) => a.end_date).filter(Boolean).sort().at(-1) ?? null;
  const { changes } = recalculateDates(plan.activities, plan.deps);

  const a = analyzeProgress(ms.points, ms.goals, ms.writingActivity, today);
  const planned = plan.budget.reduce((s, b) => s + b.planned, 0);
  const spent = plan.budget.reduce((s, b) => s + b.actual, 0);
  const budgetCap = p.budget_total ?? (planned || null);

  const parts = [planProgress, a.percent].filter((v): v is number => v != null);
  const overall = parts.length ? parts.reduce((s, v) => s + v, 0) / parts.length : null;
  const ms_st = MS_STATUS[a.status];
  const base = `/projetos/${id}`;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Visão geral"
        title={p.title}
        description={[p.genre, p.subgenre, p.target_audience].filter(Boolean).join(" · ") || "Complete o briefing para definir gênero e público."}
        actions={<Badge tone="gold">{PROJECT_STAGES[p.current_stage]}</Badge>}
      />

      <section className="mt-8 overflow-hidden rounded-[var(--radius-card)] bg-petroleo-900 text-creme shadow-[var(--shadow-card)]">
        <div className="grid gap-6 p-6 md:grid-cols-[1.2fr_2fr] md:items-center">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-ouro-300 uppercase">Progresso do livro</p>
            <p className="mt-2 font-serif text-5xl font-semibold">{overall != null ? formatPercent(overall) : "—"}</p>
            <p className="mt-1 text-sm text-creme/70">
              {overall != null ? "Média entre o avanço do planejamento e a meta de palavras (estimativa)." : "Crie o planejamento ou envie o manuscrito para medir o progresso."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <HeroStat label="Planejamento" value={planProgress != null ? formatPercent(planProgress) : "—"} bar={planProgress} />
            <HeroStat label="Manuscrito" value={a.percent != null ? formatPercent(a.percent) : ms.latest ? `${formatNumber(a.current)} pal.` : "—"} bar={a.percent} />
            <HeroStat label="Identidade" value={formatPercent(score)} bar={score} />
          </div>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-white/10 px-6 py-3 text-sm text-creme/80">
          <span>
            Término do plano: <strong className="text-creme">{formatDate(planEnd)}</strong>
          </span>
          <span>
            Prazo desejado: <strong className="text-creme">{formatDate(p.target_date)}</strong>
          </span>
          {a.projectedEnd ? (
            <span>
              Primeira versão provável: <strong className="text-creme">{formatDate(a.projectedEnd)}</strong>
            </span>
          ) : null}
          {p.target_date && planEnd && planEnd > p.target_date ? (
            <span className="flex items-center gap-1 text-ouro-300">
              <AlertTriangle size={14} /> o plano passa do prazo em {diffDays(p.target_date, planEnd)} dias
            </span>
          ) : null}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Próximas atividades" action={<LinkSm href={`${base}/planejador/atividades`}>Ver todas</LinkSm>} />
          <CardBody className="flex flex-col gap-3">
            {late.length ? (
              <p className="flex items-center gap-2 rounded-lg bg-perigo/10 px-3 py-2 text-sm font-semibold text-perigo">
                <AlertTriangle size={15} /> {late.length} atividade(s) atrasada(s)
              </p>
            ) : null}
            {changes.length ? (
              <Link href={`${base}/planejador/recalcular`} className="flex items-center gap-2 rounded-lg bg-alerta/10 px-3 py-2 text-sm text-petroleo-900 hover:underline">
                <CalendarClock size={15} className="text-alerta" /> {changes.length} data(s) em conflito com dependências
              </Link>
            ) : null}
            {next.length ? (
              <ul className="flex flex-col divide-y divide-salvia text-sm">
                {[...late.filter((l) => !next.includes(l)), ...next].slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                    <Link href={`${base}/planejador/atividades/${t.id}`} className="min-w-0 truncate text-petroleo-900 hover:underline">
                      {t.name}
                    </Link>
                    <span className={`shrink-0 text-xs ${isLate(t, today) ? "font-semibold text-perigo" : "text-cinza"}`}>
                      {isLate(t, today) ? `venceu ${formatDate(t.end_date, { day: "2-digit", month: "short" })}` : formatDate(t.start_date, { day: "2-digit", month: "short" })}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty href={`${base}/planejador`} cta="Criar o planejamento">
                Nenhuma atividade planejada.
              </Empty>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Escrita" action={<Badge tone={ms_st.tone}>{ms_st.label}</Badge>} />
          <CardBody className="flex flex-col gap-2.5 text-sm">
            {ms.latest ? (
              <>
                <Stat label="Palavras no manuscrito" value={formatNumber(a.current)} kind="real" />
                <Stat label="Nesta semana" value={`${formatNumber(a.thisWeek)}${ms.goals?.weekly_words ? ` de ${formatNumber(ms.goals.weekly_words)}` : ""}`} kind="real" />
                <Stat label="Ritmo real por semana" value={a.realPacePerWeek != null ? formatNumber(a.realPacePerWeek) : "—"} kind="estimativa" />
                <Stat label="Ritmo necessário" value={a.neededPacePerWeek != null ? formatNumber(a.neededPacePerWeek) : "—"} kind="estimativa" />
                <LinkSm href={`${base}/manuscrito`}>Abrir o manuscrito</LinkSm>
              </>
            ) : (
              <Empty href={`${base}/manuscrito`} cta="Enviar o manuscrito">
                Envie o arquivo para acompanhar palavras e ritmo.
              </Empty>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Orçamento" action={<LinkSm href={`${base}/planejador/recursos`}>Detalhes</LinkSm>} />
          <CardBody className="flex flex-col gap-2.5 text-sm">
            {plan.budget.length || p.budget_total ? (
              <>
                <Stat label="Orçamento total" value={formatCurrency(p.budget_total)} />
                <Stat label="Planejado nos itens" value={formatCurrency(planned)} />
                <Stat label="Realizado" value={formatCurrency(spent)} kind="real" />
                {budgetCap ? <ProgressBar value={spent / budgetCap} tone={spent > budgetCap ? "perigo" : "ouro"} label="Gasto em relação ao orçamento" className="mt-1" /> : null}
                {p.budget_total && planned > p.budget_total ? (
                  <p className="text-xs text-perigo">O planejado passa do orçamento em {formatCurrency(planned - p.budget_total)}.</p>
                ) : null}
              </>
            ) : (
              <Empty href={`${base}/planejador/recursos`} cta="Registrar custos">
                Nenhum custo registrado.
              </Empty>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Recomendações" description="Calculadas a partir dos dados do livro. Nada muda sem a sua aprovação." />
          <CardBody className="flex flex-col gap-3">
            <Recommendations projectId={id} items={a.recommendations} />
            {missing.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {missing.map((m) => (
                  <li key={m.key}>
                    <Link href={m.href ?? `${base}/design`} className="flex items-start gap-2 hover:underline">
                      <CircleAlert size={15} className="mt-0.5 shrink-0 text-alerta" />
                      Identidade: definir {m.label.toLowerCase()}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {!a.recommendations.length && !missing.length ? <p className="text-sm text-cinza">Tudo em ordem por aqui.</p> : null}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Atividade recente" />
          <CardBody>
            {events?.length ? (
              <ul className="flex flex-col gap-3 text-sm">
                {events.map((e) => (
                  <li key={e.id}>
                    <p className="text-petroleo-900">{e.summary}</p>
                    <p className="text-xs text-cinza">{evDate.format(new Date(e.created_at))}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-cinza">As mudanças importantes do livro aparecem aqui.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </PageContainer>
  );
}

function HeroStat({ label, value, bar }: { label: string; value: string; bar: number | null }) {
  return (
    <div className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
      <p className="text-xs text-creme/70">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <div className="mt-2 h-1.5 rounded-full bg-white/10">
        <div className="h-full rounded-full bg-ouro-400" style={{ width: `${Math.min(1, Math.max(0, bar ?? 0)) * 100}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value, kind }: { label: string; value: string; kind?: "real" | "estimativa" }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-cinza">{label}</span>
      <span className="flex flex-col items-end gap-0.5 text-right font-semibold whitespace-nowrap text-petroleo-900">
        {value}
        {kind ? <DataBadge kind={kind} /> : null}
      </span>
    </div>
  );
}

function LinkSm({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-petroleo-800 hover:underline">
      {children} <ArrowRight size={14} />
    </Link>
  );
}

function Empty({ href, cta, children }: { href: string; cta: string; children: ReactNode }) {
  return (
    <div className="text-sm text-cinza">
      <p>{children}</p>
      <ButtonLink href={href} size="sm" variant="secondary" className="mt-3">
        {cta}
      </ButtonLink>
    </div>
  );
}
