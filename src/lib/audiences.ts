// Públicos (personas) do livro, no estilo dos públicos do Meta Ads:
// cada persona tem nome, idade, gênero, local, interesses e hábitos.

export type Audience = {
  id: string;
  name: string;
  age_min: number | null;
  age_max: number | null;
  gender: "todos" | "feminino" | "masculino";
  location: string;
  faith: string;
  interests: string[];
  formats: string[];
  notes: string;
};

export const AUDIENCE_GENDERS = { todos: "Todos", feminino: "Feminino", masculino: "Masculino" } as const;

export const FAITH_STAGES = [
  "Cristão engajado na igreja",
  "Cristão pouco praticante",
  "Novo convertido",
  "Em busca espiritual",
  "Não cristão",
] as const;

export const AUDIENCE_INTERESTS: { label: string; options: string[] }[] = [
  {
    label: "Fé",
    options: ["Estudo bíblico", "Devocionais", "Teologia", "Apologética", "Missões", "Ministério jovem", "Louvor e música cristã", "Discipulado"],
  },
  {
    label: "Leitura",
    options: ["Fantasia", "Ficção científica", "Romance", "Suspense e mistério", "Ficção histórica", "Clássicos", "Mangá e HQ", "Booktok / bookstagram"],
  },
  {
    label: "Cultura e estilo de vida",
    options: ["Filmes e séries", "Animes", "Games", "RPG de mesa", "História", "Família e parentalidade", "Educação", "Escrita criativa"],
  },
];

export const AGE_LIMITS = { min: 6, max: 65 } as const;

export function newAudience(partial: Partial<Audience> = {}): Audience {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name: "",
    age_min: null,
    age_max: null,
    gender: "todos",
    location: "Brasil",
    faith: "",
    interests: [],
    formats: [],
    notes: "",
    ...partial,
  };
}

export function ageLabel(a: Pick<Audience, "age_min" | "age_max">): string {
  const { age_min: lo, age_max: hi } = a;
  if (lo == null && hi == null) return "";
  if (lo != null && hi != null) return hi >= AGE_LIMITS.max ? `${lo}+ anos` : `${lo} a ${hi} anos`;
  return lo != null ? `a partir de ${lo} anos` : `até ${hi} anos`;
}

function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
function age(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(v);
  if (v === "" || v == null || !Number.isFinite(n)) return null;
  return Math.min(AGE_LIMITS.max, Math.max(0, Math.round(n)));
}
function list(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.map((x) => str(x, 80)).filter(Boolean))].slice(0, 40) : [];
}

/** Valida o JSON vindo do formulário. Descarta personas sem nome. */
export function parseAudiences(raw: unknown): Audience[] {
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(data)) return [];
  return data
    .slice(0, 12)
    .map((d): Audience => {
      const o = (d ?? {}) as Record<string, unknown>;
      let lo = age(o.age_min);
      let hi = age(o.age_max);
      if (lo != null && hi != null && lo > hi) [lo, hi] = [hi, lo];
      const gender = o.gender === "feminino" || o.gender === "masculino" ? o.gender : "todos";
      return {
        id: str(o.id, 20) || Math.random().toString(36).slice(2, 10),
        name: str(o.name, 80),
        age_min: lo,
        age_max: hi,
        gender,
        location: str(o.location, 120),
        faith: str(o.faith, 80),
        interests: list(o.interests),
        formats: list(o.formats),
        notes: str(o.notes, 1000),
      };
    })
    .filter((a) => a.name);
}

/** Resumo em texto, guardado em target_audience e age_range para listas e para o assistente. */
export function summarizeAudiences(list: Audience[]): { target_audience: string | null; age_range: string | null } {
  if (!list.length) return { target_audience: null, age_range: null };
  const ages = list.map((a) => ageLabel(a)).filter(Boolean);
  return {
    target_audience: list.map((a) => a.name).join(", "),
    age_range: ages.length ? [...new Set(ages)].join("; ") : null,
  };
}

export function describeAudience(a: Audience): string {
  return [
    a.name,
    ageLabel(a),
    a.gender !== "todos" ? AUDIENCE_GENDERS[a.gender] : "",
    a.location,
    a.faith,
    a.interests.length ? `interesses: ${a.interests.join(", ")}` : "",
    a.formats.length ? `lê em: ${a.formats.join(", ")}` : "",
    a.notes,
  ]
    .filter(Boolean)
    .join(" · ");
}
