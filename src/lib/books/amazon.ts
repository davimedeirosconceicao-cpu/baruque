import { parseGoogleBooks, parseOpenLibrary, searchBooks, type BookResult } from "./search";

/**
 * Importação de livros a partir de um link da Amazon.
 *
 * A Baruque NÃO lê a página da Amazon (os termos de uso da Amazon proíbem
 * robôs e coleta automática). O que fazemos: tirar do próprio link o código do
 * produto (ASIN). Para livros impressos, o ASIN é o ISBN-10, e com ele buscamos
 * título, autor, sinopse e capa em catálogos públicos (Google Books e Open
 * Library). O link da Amazon fica salvo na referência e o preço é informado
 * pelo autor.
 */

const AMAZON_HOST = /(^|\.)amazon\.(com|com\.br|co\.uk|de|es|fr|it|ca|com\.mx|co\.jp|in|com\.au|nl|pt)$/i;
const SHORT_HOSTS = new Set(["amzn.to", "a.co", "amzn.eu", "amzn.com"]);

export type AmazonLink = {
  asin: string;
  /** ISBN-10 e ISBN-13 quando o ASIN é de um livro impresso. */
  isbn10: string | null;
  isbn13: string | null;
  /** Título aproximado tirado do caminho do link, quando existir. */
  slugTitle: string | null;
  /** Link limpo, sem parâmetros de rastreamento. */
  canonical: string;
};

export function isAmazonShortLink(raw: string) {
  try {
    return SHORT_HOSTS.has(new URL(raw).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isbn10to13(isbn10: string) {
  const core = "978" + isbn10.slice(0, 9);
  const sum = core.split("").reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return core + ((10 - (sum % 10)) % 10);
}

export function isValidIsbn10(s: string) {
  if (!/^\d{9}[\dX]$/i.test(s)) return false;
  const sum = s
    .toUpperCase()
    .split("")
    .reduce((acc, c, i) => acc + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

export function parseAmazonUrl(raw: string): AmazonLink | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!AMAZON_HOST.test(u.hostname)) return null;
  const path = decodeURIComponent(u.pathname);
  const m =
    path.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN|o\/ASIN|product)\/([A-Z0-9]{10})(?:[/?]|$)/i) ??
    path.match(/\/([A-Z0-9]{10})(?:\/|$)/);
  if (!m) return null;
  const asin = m[1].toUpperCase();
  const isbn10 = isValidIsbn10(asin) ? asin : null;

  // Links longos trazem o título antes do /dp/: /Nome-do-Livro-Autor/dp/ASIN
  const before = path.slice(0, path.indexOf(m[0])).split("/").filter(Boolean).pop();
  const slugTitle =
    before && !/^(dp|gp|product|-|s)$/i.test(before) && /[a-zà-ú]/i.test(before)
      ? before.replace(/[-_]+/g, " ").trim()
      : null;

  return {
    asin,
    isbn10,
    isbn13: isbn10 ? isbn10to13(isbn10) : null,
    slugTitle,
    canonical: `https://${u.hostname.replace(/^(?!www\.)/, "www.")}/dp/${asin}`,
  };
}

/** Segue o redirecionamento de links curtos (amzn.to, a.co) sem abrir a página do produto. */
export async function resolveShortLink(raw: string) {
  let current = raw.trim();
  for (let i = 0; i < 4 && isAmazonShortLink(current); i++) {
    const r = await fetch(current, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(6000) });
    const loc = r.headers.get("location");
    if (!loc) break;
    current = new URL(loc, current).toString();
  }
  return current;
}

async function googleByIsbn(isbn: string) {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", `isbn:${isbn}`);
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (key) url.searchParams.set("key", key);
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Google Books respondeu ${r.status}`);
  return parseGoogleBooks(await r.json())[0] ?? null;
}

async function openLibraryByIsbn(isbn: string) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("isbn", isbn);
  url.searchParams.set("fields", "key,title,author_name,first_publish_year,publisher,isbn,cover_i");
  const r = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Baruque/0.1 (gestao de projetos literarios)" },
  });
  if (!r.ok) throw new Error(`Open Library respondeu ${r.status}`);
  const b = parseOpenLibrary(await r.json())[0] ?? null;
  // Capa direta pelo ISBN quando a busca não trouxe uma.
  if (b && !b.cover_url) b.cover_url = `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`;
  return b;
}

type BrasilApiIsbn = {
  isbn?: string;
  title?: string;
  subtitle?: string | null;
  authors?: string[] | null;
  publisher?: string | null;
  synopsis?: string | null;
  year?: number | null;
  cover_url?: string | null;
  provider?: string;
};

/**
 * BrasilAPI: consulta pública de ISBN que reúne a CBL (agência brasileira do
 * ISBN), o Mercado Editorial, a Open Library e o Google Books. É o que
 * encontra lançamentos de editoras brasileiras que ainda não estão nos outros.
 */
async function brasilApiByIsbn(isbn: string): Promise<BookResult | null> {
  const r = await fetch(`https://brasilapi.com.br/api/isbn/v1/${isbn}`, {
    signal: AbortSignal.timeout(10000),
    headers: { "User-Agent": "Baruque/0.1 (gestao de projetos literarios)" },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`BrasilAPI respondeu ${r.status}`);
  return parseBrasilApi((await r.json()) as BrasilApiIsbn, isbn);
}

export function parseBrasilApi(d: BrasilApiIsbn, isbn: string): BookResult | null {
  if (!d?.title) return null;
  return {
    source: "brasil_api",
    external_id: d.isbn ?? isbn,
    title: d.subtitle ? `${d.title}: ${d.subtitle}` : d.title,
    authors: (d.authors ?? []).filter(Boolean),
    year: d.year ? String(d.year) : null,
    publisher: d.publisher ?? null,
    isbn: d.isbn ?? isbn,
    cover_url: d.cover_url || `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`,
    description: d.synopsis?.trim() || null,
    url: null,
  };
}

/** Tira do título do link palavras de formato que atrapalham a busca. */
export function cleanSlug(slug: string) {
  return slug
    .replace(/\b(ebook|e-book|kindle|edi[cç][aã]o|capa (comum|dura)|paperback|hardcover|livro)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function openLibraryByQuery(q: string) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "1");
  url.searchParams.set("fields", "key,title,author_name,first_publish_year,publisher,isbn,cover_i");
  const r = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Baruque/0.1 (gestao de projetos literarios)" },
  });
  if (!r.ok) throw new Error(`Open Library respondeu ${r.status}`);
  return parseOpenLibrary(await r.json())[0] ?? null;
}

/** A busca da Open Library não traz sinopse; ela fica na página da obra. */
async function fillDescription(book: BookResult) {
  if (book.description || book.source !== "open_library" || !book.external_id.startsWith("/works/")) return;
  try {
    const r = await fetch(`https://openlibrary.org${book.external_id}.json`, {
      signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "Baruque/0.1 (gestao de projetos literarios)" },
    });
    if (!r.ok) return;
    const w = (await r.json()) as { description?: string | { value?: string } };
    const d = typeof w.description === "string" ? w.description : w.description?.value;
    if (d) book.description = d.slice(0, 1200);
  } catch {
    /* sinopse é opcional */
  }
}

export type AmazonLookup = {
  link: AmazonLink;
  book: BookResult | null;
  /** "isbn": dados do mesmo livro pelo ISBN. "titulo": melhor palpite pelo título do link (conferir). */
  match: "isbn" | "titulo" | null;
  errors: string[];
};

export async function lookupAmazonLink(raw: string): Promise<AmazonLookup | { error: string }> {
  let resolved = raw;
  if (isAmazonShortLink(raw)) {
    try {
      resolved = await resolveShortLink(raw);
    } catch {
      return { error: "Não consegui abrir esse link curto. Cole o link completo da página do livro na Amazon." };
    }
  }
  const link = parseAmazonUrl(resolved);
  if (!link) return { error: "Esse não parece um link de produto da Amazon. Ele deve conter /dp/ seguido do código do livro." };

  const errors: string[] = [];
  let book: BookResult | null = null;

  if (link.isbn10 && link.isbn13) {
    for (const fn of [
      () => googleByIsbn(link.isbn13!),
      () => brasilApiByIsbn(link.isbn13!),
      () => openLibraryByIsbn(link.isbn13!),
      () => googleByIsbn(link.isbn10!),
    ]) {
      try {
        book = await fn();
        if (book) break;
      } catch (e) {
        errors.push((e as Error).message);
      }
    }
    if (book) {
      book.isbn = link.isbn13;
      await fillDescription(book);
      return { link, book, match: "isbn", errors };
    }
  }

  const terms = link.slugTitle ? cleanSlug(link.slugTitle) : "";
  if (terms) {
    const { results, errors: e } = await searchBooks(terms, "titulo");
    errors.push(...e);
    let guess = results[0] ?? null;
    if (!guess) {
      try {
        guess = await openLibraryByQuery(terms);
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
    if (guess) {
      await fillDescription(guess);
      return { link, book: guess, match: "titulo", errors };
    }
  }

  return { link, book: null, match: null, errors };
}
