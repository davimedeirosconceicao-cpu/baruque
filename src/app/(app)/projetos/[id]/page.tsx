import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { getProject } from "@/lib/data/projects";
import { PROJECT_STAGES } from "@/lib/domain";
import { identityChecks, identityScore } from "@/lib/identity";
import { requireUser } from "@/lib/supabase/server";
import { formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { ArrowRight, CircleAlert } from "lucide-react";
import Link from "next/link";

export default async function OverviewPage({ params }: PageProps<"/projetos/[id]">) {
  const { id } = await params;
  const p = await getProject(id);
  const { supabase } = await requireUser();
  const [{ data: refs }, { data: mood }] = await Promise.all([
    supabase.from("literary_references").select("id").eq("project_id", id),
    supabase.from("moodboard_items").select("id").eq("project_id", id),
  ]);
  const checks = identityChecks(p, refs ?? [], mood ?? []);
  const score = identityScore(checks);
  const missing = checks.filter((c) => !c.ok).slice(0, 5);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Visão geral"
        title={p.title}
        description={[p.genre, p.subgenre, p.target_audience].filter(Boolean).join(" · ") || "Complete o briefing para definir gênero e público."}
        actions={<Badge tone="gold">{PROJECT_STAGES[p.current_stage]}</Badge>}
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Identidade do livro" />
          <CardBody>
            <p className="text-3xl font-bold text-petroleo-900">{formatPercent(score)}</p>
            <ProgressBar value={score} className="mt-3" label="Completude da identidade" />
            <p className="mt-2 text-xs text-cinza">do essencial já definido</p>
            <ButtonLink href={`/projetos/${id}/design`} variant="ghost" size="sm" className="mt-4 -ml-3">
              Abrir Identidade do Projeto <ArrowRight size={14} />
            </ButtonLink>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Metas do projeto" />
          <CardBody className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-cinza">Extensão estimada</span>
              <span className="font-semibold">{p.est_words ? `${formatNumber(p.est_words)} palavras` : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cinza">Prazo desejado</span>
              <span className="font-semibold">{formatDate(p.target_date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cinza">Disponibilidade</span>
              <span className="font-semibold">{p.weekly_hours ? `${p.weekly_hours} h/semana` : "—"}</span>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Próximos passos" />
          <CardBody>
            {missing.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {missing.map((m) => (
                  <li key={m.key}>
                    <Link href={m.href ?? "#"} className="flex items-start gap-2 hover:underline">
                      <CircleAlert size={15} className="mt-0.5 shrink-0 text-alerta" />
                      Definir: {m.label.toLowerCase()}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-cinza">A identidade está completa. Siga para o planejamento.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </PageContainer>
  );
}
