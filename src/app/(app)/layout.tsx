import { Sidebar } from "@/components/shell/sidebar";
import { listProjects } from "@/lib/data/projects";
import { requireUser } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { user, supabase } = await requireUser();
  const [projects, profile, cookieStore] = await Promise.all([
    listProjects(),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    cookies(),
  ]);
  const active = projects.filter((p) => !p.archived_at).map((p) => ({ id: p.id, title: p.title }));
  const last = cookieStore.get("baruque_projeto")?.value;
  const fallbackProjectId = active.find((p) => p.id === last)?.id ?? active[0]?.id ?? null;
  const name =
    profile.data?.full_name || (user.user_metadata?.full_name as string | undefined) || user.email?.split("@")[0] || "Autor";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <Sidebar projects={active} fallbackProjectId={fallbackProjectId} userName={name} userEmail={user.email ?? ""} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
