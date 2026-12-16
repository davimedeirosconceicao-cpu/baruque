/** Converte um preço digitado ("49,90", "R$ 1.234,56", "39.90") em número. */
export function parsePrice(s: string) {
  const clean = s.replace(/[^\d,.]/g, "");
  if (!clean) return null;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

export function formatPrice(n: number | null) {
  return n == null ? null : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
