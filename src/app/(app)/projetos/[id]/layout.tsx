import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { getProject } from "@/lib/data/projects";
import { requireUser } from "@/lib/supabase/server";

export default async function ProjectLayout({ children, params }: LayoutProps<"/projetos/[id]">) {
  const { id } = await params;
  await getProject(id);
  // O assistente fica desligado até existir a chave da API (recurso previsto para um plano premium)
  if (!process.env.ANTHROPIC_API_KEY) return children;
  const { supabase } = await requireUser();
  const [{ data: messages }, { data: suggestions }] = await Promise.all([
    supabase.from("ai_messages").select("id, role, content").eq("project_id", id).order("created_at").limit(60),
    supabase.from("suggestions").select("id, title, rationale").eq("project_id", id).eq("origin", "ia").eq("status", "pendente").order("created_at"),
  ]);
  return (
    <>
      {children}
      <AssistantPanel
        projectId={id}
        enabled
        messages={(messages ?? []) as { id: string; role: "user" | "assistant"; content: string }[]}
        suggestions={suggestions ?? []}
      />
    </>
  );
}
