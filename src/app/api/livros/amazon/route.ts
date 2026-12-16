import { lookupAmazonLink } from "@/lib/books/amazon";
import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const url = request.nextUrl.searchParams.get("url")?.trim() ?? "";
  if (!url || url.length > 2000) return NextResponse.json({ error: "Cole o link do livro na Amazon." }, { status: 400 });
  const result = await lookupAmazonLink(url);
  return NextResponse.json(result, { status: "error" in result ? 422 : 200 });
}
