import { getProject } from "@/lib/data/projects";

export default async function ProjectLayout({ children, params }: LayoutProps<"/projetos/[id]">) {
  const { id } = await params;
  await getProject(id);
  return children;
}
