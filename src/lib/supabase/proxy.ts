import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

const PUBLIC_PATHS = ["/entrar", "/cadastrar", "/auth", "/recuperar-senha", "/privacidade", "/termos"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isLogged = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!isLogged && !isPublic) {
    const to = request.nextUrl.clone();
    to.pathname = "/entrar";
    to.search = path === "/" ? "" : `?proximo=${encodeURIComponent(path)}`;
    return NextResponse.redirect(to);
  }
  if (isLogged && (path === "/entrar" || path === "/cadastrar")) {
    const to = request.nextUrl.clone();
    to.pathname = "/projetos";
    to.search = "";
    return NextResponse.redirect(to);
  }
  return response;
}
