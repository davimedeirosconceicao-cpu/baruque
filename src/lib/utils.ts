import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const nf = new Intl.NumberFormat("pt-BR");
export const formatNumber = (n: number | null | undefined) => (n == null ? "—" : nf.format(Math.round(n)));

const cf = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatCurrency = (n: number | null | undefined) => (n == null ? "—" : cf.format(n));

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString("pt-BR", opts);
}

export function formatPercent(n: number | null | undefined, digits = 0) {
  if (n == null || Number.isNaN(n)) return "—";
  return `${(n * 100).toFixed(digits).replace(".", ",")}%`;
}

/** Converte string vazia em null e números em texto para number. */
export function emptyToNull(v: FormDataEntryValue | null): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

export function toIntOrNull(v: FormDataEntryValue | null): number | null {
  const s = emptyToNull(v);
  if (s == null) return null;
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function toNumberOrNull(v: FormDataEntryValue | null): number | null {
  const s = emptyToNull(v);
  if (s == null) return null;
  const n = Number(s.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
