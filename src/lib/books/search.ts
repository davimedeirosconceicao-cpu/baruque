export type BookResult = {
  source: "google_books" | "open_library" | "brasil_api";
  external_id: string;
  title: string;
  authors: string[];
  year: string | null;
  publisher: string | null;
  isbn: string | null;
  cover_url: string | null;
  description: string | null;
  url: string | null;
};

type GoogleVolume = {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    publisher?: string;
    description?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
    infoLink?: string;
  };
};

export function parseGoogleBooks(json: { items?: GoogleVolume[] }): BookResult[] {
  return (json.items ?? []).map((v) => {
    const i = v.volumeInfo ?? {};
    const isbn =
      i.industryIdentifiers?.find((x) => x.type === "ISBN_13")?.identifier ??
      i.industryIdentifiers?.find((x) => x.type === "ISBN_10")?.identifier ??
      null;
    const cover = i.imageLinks?.thumbnail ?? i.imageLinks?.smallThumbnail ?? null;
    return {
      source: "google_books" as const,
      external_id: v.id,
      title: [i.title, i.subtitle].filter(Boolean).join(": ") || "Sem título",
      authors: i.authors ?? [],
      year: i.publishedDate?.slice(0, 4) ?? null,
      publisher: i.publisher ?? null,
      isbn,
      cover_url: cover ? cover.replace(/^http:/, "https:") : null,
      description: i.description ? i.description.slice(0, 600) : null,
      url: i.infoLink ?? null,
    };
  });
}

type OpenLibraryDoc = {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  publisher?: string[];
  isbn?: string[];
  cover_i?: number;
};

export function parseOpenLibrary(json: { docs?: OpenLibraryDoc[] }): BookResult[] {
  return (json.docs ?? []).map((d) => ({
    source: "open_library" as const,
    external_id: d.key,
    title: d.title ?? "Sem título",
    authors: d.author_name ?? [],
    year: d.first_publish_year ? String(d.first_publish_year) : null,
    publisher: d.publisher?.[0] ?? null,
    isbn: d.isbn?.find((x) => x.length === 13) ?? d.isbn?.[0] ?? null,
    cover_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
    description: null,
    url: `https://openlibrary.org${d.key}`,
  }));
}

export async function searchBooks(q: string, by: "titulo" | "autor") {
  const errors: string[] = [];
  const results: BookResult[] = [];

  try {
    const key = process.env.GOOGLE_BOOKS_API_KEY;
    const query = by === "autor" ? `inauthor:${q}` : `intitle:${q}`;
    const url = new URL("https://www.googleapis.com/books/v1/volumes");
    url.searchParams.set("q", query);
    url.searchParams.set("maxResults", "12");
    url.searchParams.set("printType", "books");
    if (key) url.searchParams.set("key", key);
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (r.ok) results.push(...parseGoogleBooks(await r.json()));
    else errors.push(`Google Books respondeu ${r.status}`);
  } catch {
    errors.push("Google Books indisponível");
  }

  if (results.length < 6) {
    try {
      const url = new URL("https://openlibrary.org/search.json");
      url.searchParams.set(by === "autor" ? "author" : "title", q);
      url.searchParams.set("limit", "10");
      url.searchParams.set("fields", "key,title,author_name,first_publish_year,publisher,isbn,cover_i");
      const r = await fetch(url, {
        signal: AbortSignal.timeout(8000),
        headers: { "User-Agent": "Baruque/0.1 (gestao de projetos literarios)" },
      });
      if (r.ok) {
        const seen = new Set(results.map((x) => `${x.title.toLowerCase()}|${x.authors[0]?.toLowerCase()}`));
        for (const b of parseOpenLibrary(await r.json())) {
          const k = `${b.title.toLowerCase()}|${b.authors[0]?.toLowerCase()}`;
          if (!seen.has(k)) results.push(b);
        }
      } else errors.push(`Open Library respondeu ${r.status}`);
    } catch {
      errors.push("Open Library indisponível");
    }
  }

  return { results, errors };
}
