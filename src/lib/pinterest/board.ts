/**
 * Importação de pastas (boards) PÚBLICAS do Pinterest.
 *
 * Usamos o feed RSS que o próprio Pinterest publica para cada pasta pública
 * (pinterest.com/usuario/pasta.rss). Não acessamos pastas privadas nem fazemos
 * login. O feed traz os pins mais recentes da pasta (cerca de 25).
 */

const PINTEREST_HOST = /(^|\.)pinterest\.(com|com\.br|pt|co\.uk|ca|fr|de|es|it|com\.mx|jp|com\.au|ch|at|nz|ie|ph|dk|se|cl|ru)$/i;
const SHORT_HOSTS = new Set(["pin.it"]);
const RESERVED = new Set(["pin", "search", "ideas", "today", "settings", "business", "_", "resource", "explore"]);

export type BoardRef = { username: string; board: string; rss: string; pageUrl: string; host?: string };
export type Pin = { image: string; title: string | null; link: string | null };

export function isPinterestShortLink(raw: string) {
  try {
    return SHORT_HOSTS.has(new URL(raw).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function parseBoardUrl(raw: string): BoardRef | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!PINTEREST_HOST.test(u.hostname)) return null;
  const host = u.hostname.toLowerCase();
  const parts = u.pathname
    .replace(/\.rss$/, "")
    .split("/")
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));
  if (!parts.length) return null;
  const enc = (s: string) => encodeURIComponent(s);
  const [username, board] = parts;
  if (RESERVED.has(username.toLowerCase())) return null;
  // Só o perfil: usa o feed com os pins mais recentes da pessoa.
  if (!board || board === "feed" || board.startsWith("_")) {
    if (board && board !== "feed" && board !== "_created" && board !== "_saved") return null;
    return {
      username,
      board: "",
      rss: `https://www.pinterest.com/${enc(username)}/feed.rss`,
      pageUrl: `https://www.pinterest.com/${enc(username)}/`,
      host,
    };
  }
  return {
    username,
    board,
    rss: `https://www.pinterest.com/${enc(username)}/${enc(board)}.rss`,
    pageUrl: `https://www.pinterest.com/${enc(username)}/${enc(board)}/`,
    host,
  };
}

function decodeEntities(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decodeEntities(m[1]).trim() : null;
}

/** Troca a miniatura (236x) pela versão maior (736x), que o Pinterest serve no mesmo caminho. */
export function largerImage(src: string) {
  return src.replace(/\/\/i\.pinimg\.com\/\d+x(\d+)?\//, "//i.pinimg.com/736x/");
}

export function isPinterestImage(src: string) {
  try {
    const u = new URL(src);
    return u.protocol === "https:" && u.hostname === "i.pinimg.com";
  } catch {
    return false;
  }
}

export function parseBoardRss(xml: string): { title: string | null; pins: Pin[] } {
  const channel = xml.split(/<item[\s>]/i)[0];
  const title = tag(channel, "title");
  const pins: Pin[] = [];
  const seen = new Set<string>();
  for (const m of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const item = m[1];
    const description = tag(item, "description") ?? "";
    const enclosure = item.match(/<(?:enclosure|media:content)[^>]+url="([^"]+)"/i)?.[1];
    const img = enclosure ?? description.match(/<img[^>]+src="([^"]+)"/i)?.[1];
    if (!img) continue;
    const image = largerImage(decodeEntities(img));
    if (!isPinterestImage(image) || seen.has(image)) continue;
    seen.add(image);
    const t = tag(item, "title");
    pins.push({ image, title: t && t.length ? t.slice(0, 200) : null, link: tag(item, "link") });
  }
  return { title, pins };
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Baruque/0.1";

export async function resolvePinterestShortLink(raw: string) {
  let current = raw.trim();
  for (let i = 0; i < 4 && isPinterestShortLink(current); i++) {
    const r = await fetch(current, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(6000), headers: { "User-Agent": UA } });
    const loc = r.headers.get("location");
    if (!loc) break;
    current = new URL(loc, current).toString();
  }
  return current;
}

export async function fetchBoard(raw: string): Promise<{ board: BoardRef; title: string | null; pins: Pin[] } | { error: string }> {
  let url = raw.trim();
  if (isPinterestShortLink(url)) {
    try {
      url = await resolvePinterestShortLink(url);
    } catch {
      return { error: "Não consegui abrir esse link curto. Cole o link completo da pasta (pinterest.com/usuario/pasta)." };
    }
  }
  const board = parseBoardUrl(url);
  if (!board)
    return {
      error: "Esse link não parece de uma pasta ou perfil do Pinterest. Use o formato pinterest.com/usuario/nome-da-pasta (pins avulsos não funcionam).",
    };
  // O Pinterest às vezes responde diferente conforme o domínio do país: tenta o do link e o principal.
  const candidates = Array.from(new Set([board.rss.replace("www.pinterest.com", board.host ?? "www.pinterest.com"), board.rss]));
  let r: Response | null = null;
  const statuses: number[] = [];
  for (const url of candidates) {
    try {
      r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8" } });
    } catch {
      r = null;
      continue;
    }
    statuses.push(r.status);
    if (r.ok) break;
  }
  if (!r) return { error: "O Pinterest não respondeu agora. Tente de novo em instantes." };
  if (!r.ok && statuses.every((x) => x === 404))
    return { error: "Pasta não encontrada. Confira se o link está certo e se a pasta é pública (pastas secretas não podem ser importadas)." };
  if (!r.ok) return { error: `O Pinterest recusou a leitura da pasta (código ${statuses.join("/")}). Tente de novo mais tarde.` };
  const xml = await r.text();
  if (!/<rss|<channel/i.test(xml)) return { error: "O Pinterest não devolveu a lista de pins desta pasta. Ela pode ser secreta." };
  const { title, pins } = parseBoardRss(xml);
  if (!pins.length) return { error: "Não encontrei imagens nessa pasta. Ela pode estar vazia ou ser secreta." };
  return { board, title, pins };
}
