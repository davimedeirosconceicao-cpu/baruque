import { EvolutionChart } from "@/components/manuscript/evolution-chart";
import { GoogleDocsSync, type LinkedDoc } from "@/components/manuscript/google-docs-sync";
import { Recommendations } from "@/components/manuscript/recommendations";
import { UploadForm } from "@/components/manuscript/upload-form";
import { Badge, DataBadge, type Tone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { getManuscriptData } from "@/lib/data/manuscript";
import { analyzeProgress } from "@/lib/manuscript/progress";
import { formatDate, formatNumber, formatPercent } from "@/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "Manuscrito" };

const STATUS: Record<string, { label: string; tone: Tone }> = {
  sem_meta: { label: "Sem meta definida", tone: "neutral" },
  sem_dados: { label: "Aguardando o manuscrito", tone: "neutral" },
  concluido: { label: "Meta atingida", tone: "success" },
  adiantado: { label: "Adiantado", tone: "success" },
  no_ritmo: { label: "No ritmo", tone: "info" },
  atrasado: { label: "Abaixo do planejado", tone: "warning" },
};

export default async function ManuscriptPage({ params }: PageProps<"/projetos/[id]/manuscrito">) {
  const { id } = await params;
  const data = await getManuscriptData(id);
  const a = analyzeProgress(data.points, data.goals, data.writingActivity);
  const v = data.latest;
  const m = data.manuscript;
  const linked: LinkedDoc =
    m?.google_doc_id && m.source === "google_docs"
      ? { id: m.google_doc_id, name: m.google_doc_name ?? "Documento do Google Docs", url: m.google_doc_url ?? `https://docs.google.com/document/d/${m.google_doc_id}/edit`, lastSyncedAt: m.last_synced_at }
      : null;

  if (!v) {
    return (
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader eyebrow="Comece por aqui" title="Envie o seu manuscrito" description="A Baruque lê o arquivo e mede palavras, caracteres, páginas e capítulos." />
          <CardBody className="flex flex-col gap-4">
            <UploadForm projectId={id} />
            <GoogleDocsSync projectId={id} linked={linked} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="O que você vai acompanhar" />
          <CardBody className="flex flex-col gap-3 text-sm text-cinza">
            <p>Cada envio vira uma versão. Comparando as versões, a Baruque mostra quanto você escreveu na semana e no mês, o ritmo real e a data provável de conclusão.</p>
            <p>
              Defina a meta total e o prazo em{" "}
              <Link className="font-semibold text-petroleo-800 underline" href={`/projetos/${id}/manuscrito/metas`}>
                Metas de escrita
              </Link>{" "}
              para comparar o real com o planejado.
            </p>
            <Recommendations projectId={id} items={a.recommendations.filter((r) => r.id !== "enviar-manuscrito")} />
          </CardBody>
        </Card>
      </div>
    );
  }

  const st = STATUS[a.status];
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Palavras" value={formatNumber(v.word_count)} badge={<DataBadge kind="real" />} />
        <Kpi label="Caracteres com espaços" value={formatNumber(v.char_count)} sub={`${formatNumber(v.char_count_no_spaces)} sem espaços`} badge={<DataBadge kind="real" />} />
        <Kpi
          label="Páginas"
          value={formatNumber(v.page_count)}
          sub={v.page_count_is_estimate ? `Calculado com ${data.goals?.words_per_page ?? 250} palavras por página` : "Informado pelo próprio documento"}
          badge={<DataBadge kind={v.page_count_is_estimate ? "estimativa" : "real"} />}
        />
        <Kpi
          label="Capítulos"
          value={v.chapter_count ? formatNumber(v.chapter_count) : "—"}
          sub={v.chapter_count ? "Identificados pelos títulos" : "Nenhum título de capítulo encontrado"}
          badge={<DataBadge kind="real" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title="Progresso da escrita"
            description={a.target ? `Meta de ${formatNumber(a.target)} palavras${a.deadline ? ` até ${formatDate(a.deadline)}` : ""}` : "Defina uma meta para medir o progresso"}
            action={<Badge tone={st.tone}>{st.label}</Badge>}
          />
          <CardBody className="flex flex-col gap-5">
            {a.target ? (
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <p className="font-serif text-3xl font-semibold text-petroleo-900">{formatPercent(a.percent)}</p>
                  <p className="text-sm text-cinza">
                    faltam <strong className="text-petroleo-900">{formatNumber(a.remaining)}</strong> palavras
                  </p>
                </div>
                <ProgressBar value={a.percent ?? 0} marker={a.expectedPercent ?? undefined} label="Progresso da meta de palavras" />
                {a.expectedToday != null ? (
                  <p className="mt-2 text-xs text-cinza">
                    A marca dourada é onde o plano esperava estar hoje: {formatNumber(a.expectedToday)} palavras.
                  </p>
                ) : null}
              </div>
            ) : (
              <ButtonLink href={`/projetos/${id}/manuscrito/metas`} variant="secondary" size="sm" className="self-start">
                Definir metas de escrita
              </ButtonLink>
            )}
            <EvolutionChart points={data.points} target={a.target} start={a.start} deadline={a.deadline} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Ritmo" description="Calculado a partir das versões enviadas" />
          <CardBody className="flex flex-col divide-y divide-salvia">
            <Row label="Hoje" value={`${formatNumber(a.today)} palavras`} kind="real" />
            <Row label="Nesta semana" value={`${formatNumber(a.thisWeek)} palavras`} kind="real" goal={data.goals?.weekly_words} />
            <Row label="Neste mês" value={`${formatNumber(a.thisMonth)} palavras`} kind="real" goal={data.goals?.monthly_words} />
            <Row label="Ritmo real" value={a.realPacePerWeek != null ? `${formatNumber(a.realPacePerWeek)} por semana` : "Envie mais versões"} kind="estimativa" />
            <Row label="Ritmo necessário" value={a.neededPacePerWeek != null ? `${formatNumber(a.neededPacePerWeek)} por semana` : "—"} kind="estimativa" />
            <Row
              label="Conclusão provável"
              value={a.projectedEnd ? formatDate(a.projectedEnd) : "—"}
              kind="estimativa"
              note={a.deviationDays ? (a.deviationDays > 0 ? `${a.deviationDays} dias depois do prazo` : `${-a.deviationDays} dias antes do prazo`) : undefined}
            />
          </CardBody>
        </Card>
      </div>

      {a.recommendations.length ? (
        <Card>
          <CardHeader title="Recomendações" description="Nada muda sem você clicar em Aplicar." />
          <CardBody>
            <Recommendations projectId={id} items={a.recommendations} />
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Capítulos" description={`Versão ${v.version_number}, enviada em ${formatDate(v.created_at.slice(0, 10))}`} />
          <CardBody className="p-0">
            {v.chapters.length ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-salvia text-left text-xs text-cinza">
                    <th className="px-5 py-2 font-semibold">Capítulo</th>
                    <th className="px-5 py-2 text-right font-semibold">Palavras</th>
                    {data.goals?.words_per_chapter ? <th className="px-5 py-2 text-right font-semibold">da meta</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {v.chapters.map((c, i) => (
                    <tr key={i} className="border-b border-salvia/70 last:border-0">
                      <td className="px-5 py-2 text-petroleo-900">{c.title}</td>
                      <td className="px-5 py-2 text-right tabular-nums">{formatNumber(c.words)}</td>
                      {data.goals?.words_per_chapter ? (
                        <td className="px-5 py-2 text-right tabular-nums text-cinza">{formatPercent(c.words / data.goals.words_per_chapter)}</td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-5 py-6 text-sm text-cinza">
                Não encontramos títulos de capítulo. Use o estilo &quot;Título 1&quot; no Word ou comece a linha com &quot;Capítulo&quot;.
              </p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Nova versão" description="Envie o arquivo atualizado sempre que avançar." />
          <CardBody className="flex flex-col gap-4">
            <UploadForm projectId={id} compact />
            <GoogleDocsSync projectId={id} linked={linked} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, badge }: { label: string; value: string; sub?: string; badge: ReactNode }) {
  return (
    <Card>
      <CardBody className="py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-cinza">{label}</p>
          {badge}
        </div>
        <p className="mt-1 text-2xl font-bold text-petroleo-900 tabular-nums">{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-cinza">{sub}</p> : null}
      </CardBody>
    </Card>
  );
}

function Row({ label, value, kind, goal, note }: { label: string; value: string; kind: "real" | "estimativa"; goal?: number | null; note?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm text-cinza">{label}</p>
        {goal ? <p className="text-xs text-cinza/80">meta: {formatNumber(goal)}</p> : null}
        {note ? <p className="text-xs text-alerta">{note}</p> : null}
      </div>
      <div className="flex flex-col items-end gap-1">
        <p className="text-sm font-semibold text-petroleo-900">{value}</p>
        <DataBadge kind={kind} />
      </div>
    </div>
  );
}
