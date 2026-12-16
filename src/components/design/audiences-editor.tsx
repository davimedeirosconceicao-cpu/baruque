"use client";

import {
  AGE_LIMITS,
  AUDIENCE_GENDERS,
  AUDIENCE_INTERESTS,
  FAITH_STAGES,
  type Audience,
  ageLabel,
  newAudience,
} from "@/lib/audiences";
import { FORMATS } from "@/lib/domain";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronDown, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/button";
import { Input, Select, Textarea } from "../ui/form";
import { MultiPick } from "../ui/multi-pick";

const TEMPLATES: Partial<Audience>[] = [
  { name: "Adolescentes cristãos", age_min: 13, age_max: 17, faith: "Cristão engajado na igreja", interests: ["Fantasia", "Animes", "Games", "Ministério jovem"] },
  { name: "Jovens adultos leitores de fantasia", age_min: 18, age_max: 29, interests: ["Fantasia", "Booktok / bookstagram", "Filmes e séries", "RPG de mesa"] },
  { name: "Pais e famílias", age_min: 30, age_max: 50, faith: "Cristão engajado na igreja", interests: ["Família e parentalidade", "Devocionais", "Educação"] },
];

function initial(p: Project | null): Audience[] {
  if (p?.audiences?.length) return p.audiences;
  // projetos antigos: transforma o público em texto na primeira persona
  if (p?.target_audience) return [newAudience({ name: p.target_audience })];
  return [];
}

export function AudiencesEditor({ project }: { project: Project | null }) {
  const [list, setList] = useState<Audience[]>(() => initial(project));
  const [open, setOpen] = useState<string | null>(list[0]?.id ?? null);

  function update(id: string, patch: Partial<Audience>) {
    setList((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }
  function add(partial: Partial<Audience> = {}) {
    const a = newAudience(partial);
    setList((l) => [...l, a]);
    setOpen(a.id);
  }

  return (
    <div id="audiences" className="flex flex-col gap-3">
      <input type="hidden" name="audiences" value={JSON.stringify(list.filter((a) => a.name.trim()))} />
      {list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-salvia-300 bg-creme/60 p-4 text-sm text-cinza-700">
          <p className="flex items-center gap-2 font-semibold text-petroleo-900">
            <Users size={16} /> Nenhum público ainda
          </p>
          <p className="mt-1">Comece do zero ou use um modelo e ajuste.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <Button key={t.name} type="button" variant="secondary" onClick={() => add(t)}>
                {t.name}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {list.map((a, i) => {
        const expanded = open === a.id;
        const summary = [ageLabel(a), a.gender !== "todos" ? AUDIENCE_GENDERS[a.gender] : "", a.location, a.interests.length ? `${a.interests.length} interesses` : ""]
          .filter(Boolean)
          .join(" · ");
        return (
          <div key={a.id} className="rounded-xl border border-salvia-300 bg-white">
            <button
              type="button"
              onClick={() => setOpen(expanded ? null : a.id)}
              aria-expanded={expanded}
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-petroleo-900 text-sm font-bold text-ouro-400">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-petroleo-900">{a.name || "Público sem nome"}</span>
                {summary ? <span className="block truncate text-xs text-cinza">{summary}</span> : null}
              </span>
              <ChevronDown size={18} className={cn("shrink-0 text-cinza transition-transform", expanded && "rotate-180")} />
            </button>

            {expanded ? (
              <div className="grid gap-4 border-t border-salvia px-4 py-4 md:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900 md:col-span-2">
                  Nome do público
                  <Input value={a.name} onChange={(e) => update(a.id, { name: e.target.value })} placeholder="Ex.: Adolescentes cristãos que leem fantasia" />
                </label>
                <div className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900">
                  Idade
                  <div className="flex items-center gap-2">
                    <Select
                      aria-label="Idade mínima"
                      value={a.age_min ?? ""}
                      onChange={(e) => update(a.id, { age_min: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">Mín.</option>
                      {ages().map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </Select>
                    <span className="font-normal text-cinza">até</span>
                    <Select
                      aria-label="Idade máxima"
                      value={a.age_max ?? ""}
                      onChange={(e) => update(a.id, { age_max: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">Máx.</option>
                      {ages().map((n) => (
                        <option key={n} value={n}>
                          {n === AGE_LIMITS.max ? `${n}+` : n}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900">
                  Gênero
                  <div className="flex gap-1.5" role="radiogroup" aria-label="Gênero">
                    {(Object.keys(AUDIENCE_GENDERS) as Audience["gender"][]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        role="radio"
                        aria-checked={a.gender === g}
                        onClick={() => update(a.id, { gender: g })}
                        className={cn(
                          "h-10 flex-1 rounded-lg border text-sm font-semibold",
                          a.gender === g ? "border-petroleo-800 bg-petroleo-900 text-creme" : "border-salvia-300 bg-white text-petroleo-800",
                        )}
                      >
                        {AUDIENCE_GENDERS[g]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900">
                  Localização
                  <Input value={a.location} onChange={(e) => update(a.id, { location: e.target.value })} placeholder="Ex.: Brasil, Nordeste, São Paulo" />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900">
                  Relação com a fé
                  <Select value={a.faith} onChange={(e) => update(a.id, { faith: e.target.value })}>
                    <option value="">Selecione</option>
                    {FAITH_STAGES.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </Select>
                </label>
                <div className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900 md:col-span-2">
                  Interesses
                  <MultiPick value={a.interests} onChange={(v) => update(a.id, { interests: v })} groups={AUDIENCE_INTERESTS} />
                </div>
                <div className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900 md:col-span-2">
                  Formatos que esse público lê
                  <MultiPick value={a.formats} onChange={(v) => update(a.id, { formats: v })} groups={[{ options: FORMATS }]} />
                </div>
                <label className="flex flex-col gap-1.5 text-sm font-semibold text-petroleo-900 md:col-span-2">
                  Observações
                  <Textarea
                    value={a.notes}
                    onChange={(e) => update(a.id, { notes: e.target.value })}
                    placeholder="Dores, desejos, onde encontra livros, o que espera desta história…"
                  />
                </label>
                <div className="md:col-span-2">
                  <Button type="button" variant="ghost" onClick={() => setList((l) => l.filter((x) => x.id !== a.id))}>
                    <Trash2 size={15} /> Remover público
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}

      {list.length > 0 && list.length < 12 ? (
        <div>
          <Button type="button" variant="secondary" onClick={() => add()}>
            <Plus size={15} /> Adicionar público
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ages(): number[] {
  const out: number[] = [];
  for (let n = AGE_LIMITS.min; n <= AGE_LIMITS.max; n++) out.push(n);
  return out;
}
