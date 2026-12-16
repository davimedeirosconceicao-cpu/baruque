import { requireUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/** Baixa uma versão do manuscrito por meio de um link assinado de curta duração. */
export async function GET(_: Request, ctx: RouteContext<"/projetos/[id]/manuscrito/versoes/[vid]/baixar">) {
  const { id, vid } = await ctx.params;
  const { supabase } = await requireUser();
  const { data: v } = await supabase.from("manuscript_versions").select("storage_path, file_name").eq("id", vid).eq("project_id", id).maybeSingle();
  if (!v?.storage_path) return new NextResponse("Versão não encontrada.", { status: 404 });
  const { data } = await supabase.storage.from("manuscripts").createSignedUrl(v.storage_path, 60, { download: v.file_name ?? true });
  if (!data?.signedUrl) return new NextResponse("Não foi possível gerar o link.", { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
