import { ActivityList } from "@/components/planner/activity-list";
import { PlanEmpty } from "@/components/planner/plan-empty";
import { getPlannerData } from "@/lib/data/planner";
import { getProject } from "@/lib/data/projects";
import { todayISO } from "@/lib/dates";

export const metadata = { title: "Atividades" };

export default async function ActivitiesPage({ params }: PageProps<"/projetos/[id]/planejador/atividades">) {
  const { id } = await params;
  const data = await getPlannerData(id);
  if (!data.activities.length && !data.phases.length) return <PlanEmpty project={await getProject(id)} hasTemplates />;
  return <ActivityList projectId={id} {...data} today={todayISO()} />;
}
