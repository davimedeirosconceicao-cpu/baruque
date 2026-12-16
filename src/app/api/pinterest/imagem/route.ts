import { isPinterestImage } from "@/lib/pinterest/board";
import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

const MAX_BYTES = 10 * 1024 * 1024;

/** Baixa uma imagem de pin (somente i.pinimg.com) para o navegador poder enviá-la ao moodboard. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const src = request.nextUrl.searchParams.get("src") ?? "";
  if (!isPinterestImage(src)) return NextResponse.json({ error: "Imagem inválida" }, { status: 400 });

  let r = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(10000) }).catch(() => null);
  // Alguns pins não têm a versão 736x: tenta a original.
  if (r && r.status === 404) r = await fetch(src.replace("/736x/", "/originals/"), { redirect: "error", signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r || !r.ok) return NextResponse.json({ error: "Imagem indisponível" }, { status: 502 });

  const type = r.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return NextResponse.json({ error: "Não é uma imagem" }, { status: 415 });
  const len = Number(r.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return NextResponse.json({ error: "Imagem grande demais" }, { status: 413 });
  const body = await r.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return NextResponse.json({ error: "Imagem grande demais" }, { status: 413 });

  return new NextResponse(body, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" } });
}
