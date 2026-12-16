import type { LiteraryReference, MoodboardItem, Project } from "./types";

export type IdentityCheck = { key: string; label: string; ok: boolean; step?: number; href?: string; weight: number };

/** Verifica quais informações essenciais da Identidade do Projeto ainda faltam. */
export function identityChecks(
  p: Project,
  refs: Pick<LiteraryReference, "id">[] = [],
  mood: Pick<MoodboardItem, "id">[] = [],
): IdentityCheck[] {
  const base = `/projetos/${p.id}/design`;
  const has = (v: unknown) => v != null && String(v).trim() !== "";
  const vi = p.visual_identity ?? {};
  return [
    { key: "title", label: "Título provisório", ok: has(p.title) && p.title !== "Livro sem título", step: 1, weight: 1 },
    { key: "author", label: "Autor", ok: has(p.author_name), step: 1, weight: 0.5 },
    { key: "genre", label: "Gênero literário", ok: has(p.genre), step: 2, weight: 1 },
    { key: "subgenre", label: "Subgênero", ok: has(p.subgenre), step: 2, weight: 1 },
    { key: "audience", label: "Pelo menos um público (persona)", ok: (p.audiences?.length ?? 0) > 0 || has(p.target_audience), step: 2, weight: 1 },
    { key: "format", label: "Formato pretendido", ok: has(p.intended_format), step: 2, weight: 0.5 },
    {
      key: "size",
      label: "Extensão estimada",
      ok: has(p.est_words) || has(p.est_pages) || has(p.est_chars),
      step: 3,
      weight: 1,
    },
    { key: "premise", label: "Premissa", ok: has(p.premise), step: 4, weight: 1.5 },
    { key: "synopsis", label: "Sinopse preliminar", ok: has(p.synopsis), step: 4, weight: 1 },
    { key: "theme", label: "Tema central e mensagem", ok: has(p.central_theme) && has(p.core_message), step: 4, weight: 1 },
    {
      key: "experience",
      label: "Experiência, tom, emoções e atmosfera",
      ok: has(p.reader_experience) && has(p.voice_tone) && has(p.emotions) && has(p.atmosphere),
      step: 4,
      weight: 1,
    },
    { key: "deadline", label: "Prazo desejado", ok: has(p.target_date), step: 5, weight: 1 },
    { key: "availability", label: "Disponibilidade semanal", ok: has(p.weekly_hours), step: 5, weight: 1 },
    { key: "refs", label: "Pelo menos 3 referências", ok: refs.length >= 3, href: `${base}/referencias`, weight: 1 },
    {
      key: "mood",
      label: "Moodboard com imagens ou descrições",
      ok: mood.length > 0 || has(vi.atmosphere) || has(vi.art_style),
      href: `${base}/moodboard`,
      weight: 1,
    },
    { key: "palette", label: "Paleta de cores definida", ok: (vi.palette?.length ?? 0) > 0, href: `${base}/moodboard`, weight: 0.5 },
  ].map((c) => ({ ...c, href: c.href ?? (c.step ? `${base}/briefing?etapa=${c.step}` : base) }));
}

export function identityScore(checks: IdentityCheck[]) {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const done = checks.reduce((s, c) => s + (c.ok ? c.weight : 0), 0);
  return total ? done / total : 0;
}
