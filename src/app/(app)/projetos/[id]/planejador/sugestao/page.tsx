import { PlanDraftEditor } from "@/components/planner/plan-draft-editor";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { rejectSuggestion } from "@/lib/actions/planner";
import type { PlanDraft } from "@/lib/planner";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Planejamento sugerido" };

export default async function SuggestionPage({ params, searchParams }: PageProps<"/projetos/[id]/planejador/sugestao">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data: s } = await supabase
    .from("suggestions")
    .select("*")
    .eq("project_id", id)
    .eq("id", String(sp.s ?? ""))
    .maybeSingle();
  if (!s || s.status !== "pendente")
    return <EmptyState title="Sugestão não encontrada">Ela pode já ter sido aprovada ou descartada.</EmptyState>;

  return (
    <div className="flex flex-col gap-4">
      <PlanDraftEditor projectId={id} suggestionId={s.id} initial={s.payload as PlanDraft} />
      <form action={rejectSuggestion}>
        <input type="hidden" name="id" value={s.id} />
        <input type="hidden" name="project_id" value={id} />
        <input type="hidden" name="back" value={`/projetos/${id}/planejador`} />
        <Button variant="ghost" type="submit">
          Descartar sugestão
        </Button>
      </form>
    </div>
  );
}
