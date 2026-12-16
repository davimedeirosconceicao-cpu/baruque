import { BriefingWizard } from "@/components/design/briefing-wizard";
import { getProject } from "@/lib/data/projects";
import { BRIEFING_STEPS } from "@/lib/domain";

export const metadata = { title: "Briefing" };

export default async function BriefingPage({ params, searchParams }: PageProps<"/projetos/[id]/design/briefing">) {
  const { id } = await params;
  const sp = await searchParams;
  const project = await getProject(id);
  const raw = Number(sp.etapa ?? Math.min(project.briefing_step + 1, BRIEFING_STEPS.length));
  const step = Math.min(Math.max(1, Number.isFinite(raw) ? raw : 1), BRIEFING_STEPS.length) - 1;
  return (
    <>
      {sp.salvo ? (
        <p role="status" className="mb-4 rounded-lg bg-sucesso/10 px-3 py-2 text-sm text-sucesso">
          Alterações salvas.
        </p>
      ) : null}
      <BriefingWizard key={step} project={project} step={step} />
    </>
  );
}
