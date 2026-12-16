import "server-only";
import JSZip from "jszip";
import mammoth from "mammoth";
import { measure, type TextMetrics } from "./metrics";

export type Extracted = TextMetrics & { pages: number | null; pagesFromDocument: boolean };

function decodeEntities(s: string) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

/** Extrai parágrafos e títulos de um .docx usando a estrutura do documento. */
export async function extractDocx(buffer: Buffer): Promise<Extracted> {
  const { value: html } = await mammoth.convertToHtml({ buffer });
  const paragraphs: string[] = [];
  const headings = new Set<number>();
  const re = /<(h[1-6]|p|li)[^>]*>([\s\S]*?)<\/\1>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const text = decodeEntities(m[2].replace(/<[^>]+>/g, "")).trim();
    if (!text) continue;
    if (/^h[12]$/.test(m[1])) headings.add(paragraphs.length);
    paragraphs.push(text);
  }
  const metrics = measure(paragraphs, headings);

  // O Word grava o número de páginas em docProps/app.xml ao salvar
  let pages: number | null = null;
  try {
    const zip = await JSZip.loadAsync(buffer);
    const app = await zip.file("docProps/app.xml")?.async("string");
    const found = app?.match(/<Pages>(\d+)<\/Pages>/);
    if (found) pages = Number(found[1]) || null;
    // Só confiamos no valor se ele for plausível: programas que não paginam (ou modelos
    // antigos) deixam o número desatualizado. Fora de 100 a 900 palavras por página, estimamos.
    if (pages && (metrics.words / pages > 900 || metrics.words / pages < 100)) pages = null;
  } catch {
    pages = null;
  }
  return { ...metrics, pages, pagesFromDocument: pages != null };
}

export function extractPlainText(text: string): Extracted {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return { ...measure(paragraphs), pages: null, pagesFromDocument: false };
}
