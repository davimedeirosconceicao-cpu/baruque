import { searchBooks } from "@/lib/books/search";
import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const by = request.nextUrl.searchParams.get("por") === "autor" ? "autor" : "titulo";
  if (q.length < 2) return NextResponse.json({ results: [], errors: [] });
  return NextResponse.json(await searchBooks(q.slice(0, 120), by));
}
