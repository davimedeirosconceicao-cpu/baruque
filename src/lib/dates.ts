// Datas de calendário (YYYY-MM-DD) tratadas em UTC para evitar desvios de fuso.

const DAY = 86_400_000;

export const parseISO = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export const toISO = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (iso: string, n: number) => toISO(parseISO(iso) + n * DAY);

/** Diferença em dias corridos (b - a). */
export const diffDays = (a: string, b: string) => Math.round((parseISO(b) - parseISO(a)) / DAY);

/** Duração inclusiva: uma atividade que começa e termina no mesmo dia dura 1 dia. */
export const durationInclusive = (start: string, end: string) => diffDays(start, end) + 1;

export const todayISO = (now: Date = new Date()) => {
  // Data local do usuário no servidor de execução; suficiente para o MVP.
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const maxISO = (...dates: (string | null | undefined)[]) =>
  dates.filter(Boolean).sort().at(-1) as string | undefined;

export const minISO = (...dates: (string | null | undefined)[]) =>
  dates.filter(Boolean).sort().at(0) as string | undefined;

/** Início da semana (segunda-feira) de uma data. */
export const startOfWeek = (iso: string) => {
  const dow = new Date(parseISO(iso)).getUTCDay(); // 0 = domingo
  return addDays(iso, -((dow + 6) % 7));
};
