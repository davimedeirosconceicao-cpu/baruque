import { PageContainer, PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { deleteProject, updateProfile } from "@/lib/actions/projects";
import { listProjects } from "@/lib/data/projects";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Configurações" };

export default async function SettingsPage({ searchParams }: PageProps<"/configuracoes">) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const [{ data: profile }, projects] = await Promise.all([
    supabase.from("profiles").select("full_name, pen_name").eq("id", user.id).maybeSingle(),
    listProjects(),
  ]);
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider ?? "email"];

  return (
    <PageContainer>
      <PageHeader eyebrow="Configurações" title="Sua conta" />
      <div className="mt-8 grid max-w-3xl gap-6">
        {sp.salvo ? <p className="rounded-lg bg-sucesso/10 px-3 py-2 text-sm text-sucesso">Perfil atualizado.</p> : null}
        <Card>
          <CardHeader title="Perfil" description={`Conta: ${user.email} · Acesso via ${providers.map((p) => (p === "google" ? "Google" : "e-mail")).join(" e ")}`} />
          <CardBody>
            <form action={updateProfile} className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="full_name">
                <Input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} />
              </Field>
              <Field label="Nome literário (pseudônimo)" htmlFor="pen_name">
                <Input id="pen_name" name="pen_name" defaultValue={profile?.pen_name ?? ""} />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit">Salvar perfil</Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card className="border-perigo/30">
          <CardHeader title="Excluir um livro" description="Remove o projeto, seus arquivos e todo o histórico. Esta ação não pode ser desfeita." />
          <CardBody>
            {sp.erro ? <p className="mb-3 text-sm text-perigo">O título digitado não confere. Nada foi excluído.</p> : null}
            <form action={deleteProject} className="grid gap-4 sm:grid-cols-2">
              <Field label="Livro" htmlFor="project_id">
                <Select id="project_id" name="project_id" required>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Digite o título do livro para confirmar" htmlFor="confirm">
                <Input id="confirm" name="confirm" required />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" variant="danger" disabled={!projects.length}>
                  Excluir definitivamente
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </PageContainer>
  );
}
