"use client";

import { saveBriefingStep } from "@/lib/actions/projects";
import { BRIEFING_STEPS, FORMATS, MEASURE_UNITS, PROJECT_STAGES } from "@/lib/domain";
import { PROPOSAL_HELP } from "@/lib/briefing-help";
import { TRIM_SIZES, wordsPerPage } from "@/lib/trim-sizes";
import { CDD_GROUPS, GENRES, findCdd, splitList, subgenresFor } from "@/lib/taxonomy";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Calculator, Check, ChevronLeft, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { DataBadge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Field, Input, Select, Textarea } from "../ui/form";
import { MultiPick } from "../ui/multi-pick";
import { AudiencesEditor } from "./audiences-editor";
import { TrimSizePicker } from "./trim-size-picker";

// Médias usadas apenas para estimativas de conversão (marcadas como tal na interface)
const CHARS_PER_WORD = 5.8;

export function BriefingWizard({ project, step }: { project: Project | null; step: number }) {
  const [state, action, pending] = useActionState(saveBriefingStep, undefined);
  const last = BRIEFING_STEPS.length - 1;
  const p = project;

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <nav aria-label="Etapas do cadastro">
        <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
          {BRIEFING_STEPS.map((s, i) => {
            const done = p ? i < (p.briefing_step ?? 0) : false;
            const current = i === step;
            const reachable = p != null || i === 0;
            const inner = (
              <span
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm whitespace-nowrap",
                  current ? "bg-petroleo-900 font-semibold text-creme" : "text-cinza-700",
                  reachable && !current && "hover:bg-salvia",
                )}
              >
                <span
                  className={cn(
                    "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                    current ? "bg-ouro-400 text-petroleo-950" : done ? "bg-sucesso text-white" : "bg-salvia text-cinza-700",
                  )}
                >
                  {done && !current ? <Check size={13} /> : i + 1}
                </span>
                {s.label}
              </span>
            );
            return (
              <li key={s.key}>
                {reachable && p ? (
                  <Link href={`/projetos/${p.id}/design/briefing?etapa=${i + 1}`} aria-current={current ? "step" : undefined}>
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <Card>
        <form action={action} className="flex flex-col">
          <input type="hidden" name="project_id" value={p?.id ?? ""} />
          <input type="hidden" name="step" value={step} />
          <div className="border-b border-salvia px-6 py-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ouro-500">
              Etapa {step + 1} de {BRIEFING_STEPS.length}
            </p>
            <h2 className="mt-1 text-xl font-bold text-petroleo-900">{BRIEFING_STEPS[step].label}</h2>
          </div>

          <div className="grid gap-5 px-6 py-6 md:grid-cols-2">
            {step === 0 ? <StepIdentification p={p} /> : null}
            {step === 1 ? <StepCharacteristics p={p} /> : null}
            {step === 2 ? <StepDimension p={p} /> : null}
            {step === 3 ? <StepProposal p={p} /> : null}
            {step === 4 ? <StepContext p={p} /> : null}
          </div>

          {state?.error ? (
            <p role="alert" className="mx-6 mb-4 rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-salvia bg-creme/60 px-6 py-4">
            <div>
              {step > 0 ? (
                <Button type="submit" name="intent" value="back" variant="ghost" disabled={pending}>
                  <ChevronLeft size={16} /> Voltar
                </Button>
              ) : null}
            </div>
            <div className="flex gap-2">
              {p ? (
                <Button type="submit" name="intent" value="save" variant="secondary" disabled={pending}>
                  Salvar
                </Button>
              ) : null}
              {step < last ? (
                <Button type="submit" name="intent" value="next" disabled={pending}>
                  {pending ? "Salvando…" : p ? "Salvar e continuar" : "Criar livro e continuar"} <ChevronRight size={16} />
                </Button>
              ) : (
                <Button type="submit" name="intent" value="finish" variant="gold" disabled={pending}>
                  {pending ? "Salvando…" : "Concluir cadastro"} <Check size={16} />
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

function StepIdentification({ p }: { p: Project | null }) {
  return (
    <>
      <Field label="Título provisório" htmlFor="title" className="md:col-span-2">
        <Input id="title" name="title" required defaultValue={p?.title ?? ""} placeholder="Ex.: O Escriba das Montanhas" />
      </Field>
      <Field label="Subtítulo" htmlFor="subtitle" className="md:col-span-2">
        <Input id="subtitle" name="subtitle" defaultValue={p?.subtitle ?? ""} />
      </Field>
      <Field label="Autor" htmlFor="author_name" hint="Nome como aparecerá na capa, ou pseudônimo.">
        <Input id="author_name" name="author_name" defaultValue={p?.author_name ?? ""} />
      </Field>
      <Field label="Série ou coleção" htmlFor="series" hint="Deixe em branco se for um livro único.">
        <Input id="series" name="series" defaultValue={p?.series ?? ""} placeholder="Ex.: Crônicas de Arcanis, volume 1" />
      </Field>
    </>
  );
}

function StepCharacteristics({ p }: { p: Project | null }) {
  const knownClass = findCdd(p?.bibliographic_class);
  const [cls, setCls] = useState<string>(knownClass?.code ?? (p?.bibliographic_class ? "__outra" : ""));
  const [genres, setGenres] = useState<string[]>(splitList(p?.genre));
  const [subgenres, setSubgenres] = useState<string[]>(splitList(p?.subgenre));
  const [formats, setFormats] = useState<string[]>(splitList(p?.intended_format));
  const available = subgenresFor(genres);

  function changeGenres(next: string[]) {
    setGenres(next);
    const nextAvail = subgenresFor(next);
    const keep = new Set([...nextAvail.christian, ...nextAvail.general]);
    // tira os subgêneros que deixaram de valer, mas mantém valores antigos fora da lista
    const before = subgenresFor(genres);
    const wasListed = new Set([...before.christian, ...before.general]);
    setSubgenres((s) => s.filter((v) => keep.has(v) || !wasListed.has(v)));
  }

  return (
    <>
      <div className="flex gap-3 rounded-lg bg-salvia/70 p-3 text-sm text-petroleo-800 md:col-span-2">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>
          <strong>Gênero literário</strong> é a forma da obra (romance, novela, conto). <strong>Subgênero</strong> é o tipo de
          história (fantasia cristã, suspense). <strong>Classificação bibliográfica</strong> é o código usado na ficha
          catalográfica e no ISBN. As listas seguem a Classificação Decimal de Dewey (CDD 23), classe 800 e Tabela 3.
        </p>
      </div>
      <Field label="Gênero literário" htmlFor="genre" hint="Escolha um ou mais." className="md:col-span-2">
        <MultiPick
          id="genre"
          name="genre"
          value={genres}
          onChange={changeGenres}
          groups={[
            { label: "Ficção", options: GENRES.filter((g) => g.group === "ficcao").map((g) => g.label) },
            { label: "Outras formas", options: GENRES.filter((g) => g.group !== "ficcao").map((g) => g.label) },
          ]}
        />
      </Field>
      <Field label="Subgênero" htmlFor="subgenre" hint="As opções dependem dos gêneros escolhidos. Escolha um ou mais." className="md:col-span-2">
        <MultiPick
          id="subgenre"
          name="subgenre"
          value={subgenres}
          onChange={setSubgenres}
          empty="Escolha um gênero primeiro para ver os subgêneros."
          groups={[
            { label: "Sugestões para ficção cristã", options: available.christian },
            { label: "Outros subgêneros", options: available.general },
          ]}
        />
      </Field>
      <Field
        label="Classificação bibliográfica (CDD)"
        htmlFor="bibliographic_class"
        hint="Referência para a ficha catalográfica e o cadastro do ISBN. A confirmação final é da agência ou do bibliotecário."
        className="md:col-span-2"
      >
        <Select id="bibliographic_class" name="bibliographic_class" value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="">Ainda não sei</option>
          {CDD_GROUPS.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.classes.map((c) => (
                <option key={`${g.group}-${c.code}`} value={c.code}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="__outra">Outra classificação (fora da lista)…</option>
        </Select>
        {cls === "__outra" ? (
          <Input
            name="bibliographic_class_custom"
            defaultValue={knownClass ? "" : (p?.bibliographic_class ?? "")}
            placeholder="Ex.: código Thema ou classe CDD fora da literatura"
            className="mt-2"
          />
        ) : null}
      </Field>
      <Field label="Públicos (personas)" htmlFor="audiences" className="md:col-span-2" hint="Crie um público para cada tipo de leitor que você quer alcançar.">
        <AudiencesEditor project={p} />
      </Field>
      <Field label="Idioma" htmlFor="language">
        <Input id="language" name="language" defaultValue={p?.language ?? "Português (Brasil)"} />
      </Field>
      <Field label="Formato pretendido" htmlFor="intended_format" hint="Escolha um ou mais." className="md:col-span-2">
        <MultiPick id="intended_format" name="intended_format" value={formats} onChange={setFormats} groups={[{ options: FORMATS }]} />
      </Field>
    </>
  );
}

function StepDimension({ p }: { p: Project | null }) {
  const [unit, setUnit] = useState(p?.measure_unit ?? "words");
  const [trim, setTrim] = useState(p?.trim_size ?? "");
  const [words, setWords] = useState(p?.est_words?.toString() ?? "");
  const [pages, setPages] = useState(p?.est_pages?.toString() ?? "");
  const [chars, setChars] = useState(p?.est_chars?.toString() ?? "");
  const [source, setSource] = useState<"words" | "pages" | "chars">("words");
  const [estimated, setEstimated] = useState(false);
  const wpp = wordsPerPage(trim);
  const trimInfo = TRIM_SIZES.find((t) => t.key === trim);
  const sourceValue = Number({ words, pages, chars }[source]) || 0;

  function calculate() {
    const n = sourceValue;
    if (!n) return;
    const w = source === "words" ? n : source === "pages" ? n * wpp : n / CHARS_PER_WORD;
    if (source !== "words") setWords(String(Math.round(w)));
    if (source !== "pages") setPages(String(Math.round(w / wpp)));
    if (source !== "chars") setChars(String(Math.round(w * CHARS_PER_WORD)));
    setEstimated(true);
  }

  function edit(kind: "words" | "pages" | "chars", v: string) {
    ({ words: setWords, pages: setPages, chars: setChars })[kind](v);
    setSource(kind);
    setEstimated(false);
  }

  const sourceLabel = { words: "das palavras", pages: "das páginas", chars: "dos caracteres" }[source];

  return (
    <>
      <Field
        label="Dimensão pretendida do livro"
        htmlFor="trim_size"
        hint="Define quantas palavras cabem em cada página. A mão ao lado de cada livro está na mesma escala."
        className="md:col-span-2"
      >
        <TrimSizePicker value={trim} onChange={setTrim} />
      </Field>

      <div className="rounded-xl border border-ouro-400/60 bg-ouro-400/10 p-4 md:col-span-2">
        <p className="text-sm font-bold text-petroleo-900">Extensão estimada</p>
        <p className="mt-0.5 text-sm text-cinza-700">
          Preencha só um dos três campos e clique em <strong>Calcular</strong>: a Baruque estima os outros dois
          {trimInfo ? ` para o formato ${trimInfo.label}` : ""}.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Field label="Palavras" htmlFor="est_words">
            <Input id="est_words" name="est_words" inputMode="numeric" value={words} onChange={(e) => edit("words", e.target.value)} placeholder="Ex.: 70000" />
          </Field>
          <Field label="Páginas" htmlFor="est_pages">
            <Input id="est_pages" name="est_pages" inputMode="numeric" value={pages} onChange={(e) => edit("pages", e.target.value)} placeholder="Ex.: 250" />
          </Field>
          <Field label="Caracteres" htmlFor="est_chars">
            <Input id="est_chars" name="est_chars" inputMode="numeric" value={chars} onChange={(e) => edit("chars", e.target.value)} placeholder="Ex.: 400000" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" variant="gold" onClick={calculate} disabled={!sourceValue}>
            <Calculator size={16} /> Calcular a partir {sourceLabel}
          </Button>
          {estimated ? (
            <p className="flex flex-wrap items-center gap-2 text-xs text-cinza-700">
              <DataBadge kind="estimativa" /> {wpp} palavras por página{trimInfo ? ` (${trimInfo.label})` : " (média geral)"} e{" "}
              {CHARS_PER_WORD.toString().replace(".", ",")} caracteres por palavra. Ajuste se quiser.
            </p>
          ) : null}
        </div>
      </div>

      <Field label="Unidade de medida principal" htmlFor="measure_unit" hint="É a unidade usada nas metas e no acompanhamento." className="md:col-span-2">
        <div className="flex flex-wrap gap-2" role="radiogroup" id="measure_unit">
          {(Object.keys(MEASURE_UNITS) as (keyof typeof MEASURE_UNITS)[]).map((u) => (
            <label
              key={u}
              className={cn(
                "cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold",
                unit === u ? "border-petroleo-800 bg-petroleo-900 text-creme" : "border-salvia-300 bg-white text-petroleo-800",
              )}
            >
              <input type="radio" name="measure_unit" value={u} checked={unit === u} onChange={() => setUnit(u)} className="sr-only" />
              {MEASURE_UNITS[u]}
            </label>
          ))}
        </div>
      </Field>
      <Field label={`Meta mínima (${MEASURE_UNITS[unit].toLowerCase()})`} htmlFor="goal_min" hint="Opcional, quando houver uma faixa aceitável.">
        <Input id="goal_min" name="goal_min" inputMode="numeric" defaultValue={p?.goal_min ?? ""} />
      </Field>
      <Field label={`Meta máxima (${MEASURE_UNITS[unit].toLowerCase()})`} htmlFor="goal_max">
        <Input id="goal_max" name="goal_max" inputMode="numeric" defaultValue={p?.goal_max ?? ""} />
      </Field>
    </>
  );
}

function StepProposal({ p }: { p: Project | null }) {
  return (
    <>
      <Field label="Premissa resumida" htmlFor="premise" help={PROPOSAL_HELP.premise} hint="Uma ou duas frases: quem, o que quer e o que está em jogo." className="md:col-span-2">
        <Textarea id="premise" name="premise" rows={3} defaultValue={p?.premise ?? ""} />
      </Field>
      <Field label="Sinopse preliminar" htmlFor="synopsis" help={PROPOSAL_HELP.synopsis} className="md:col-span-2">
        <Textarea id="synopsis" name="synopsis" rows={6} defaultValue={p?.synopsis ?? ""} />
      </Field>
      <Field label="Tema central" htmlFor="central_theme" help={PROPOSAL_HELP.central_theme}>
        <Input id="central_theme" name="central_theme" defaultValue={p?.central_theme ?? ""} placeholder="Ex.: fidelidade em tempos de perda" />
      </Field>
      <Field label="Mensagem ou reflexão principal" htmlFor="core_message" help={PROPOSAL_HELP.core_message}>
        <Input id="core_message" name="core_message" defaultValue={p?.core_message ?? ""} />
      </Field>
      <Field label="Experiência que deseja proporcionar ao leitor" htmlFor="reader_experience" help={PROPOSAL_HELP.reader_experience} className="md:col-span-2">
        <Textarea id="reader_experience" name="reader_experience" rows={3} defaultValue={p?.reader_experience ?? ""} />
      </Field>
      <Field label="Como o livro deve soar?" htmlFor="voice_tone" help={PROPOSAL_HELP.voice_tone} hint="Voz narrativa, ritmo, linguagem.">
        <Textarea id="voice_tone" name="voice_tone" rows={3} defaultValue={p?.voice_tone ?? ""} />
      </Field>
      <Field label="Quais emoções deve despertar?" htmlFor="emotions" help={PROPOSAL_HELP.emotions}>
        <Textarea id="emotions" name="emotions" rows={3} defaultValue={p?.emotions ?? ""} />
      </Field>
      <Field label="Qual atmosfera narrativa pretende construir?" htmlFor="atmosphere" help={PROPOSAL_HELP.atmosphere} className="md:col-span-2">
        <Textarea id="atmosphere" name="atmosphere" rows={3} defaultValue={p?.atmosphere ?? ""} />
      </Field>
    </>
  );
}

function StepContext({ p }: { p: Project | null }) {
  return (
    <>
      <div className="flex gap-3 rounded-lg bg-salvia/70 p-3 text-sm text-petroleo-800 md:col-span-2">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>Estas respostas alimentam o planejamento sugerido. Nada é criado no seu cronograma sem a sua aprovação.</p>
      </div>
      <Field label="Em que estágio o livro está hoje?" htmlFor="current_stage">
        <Select id="current_stage" name="current_stage" defaultValue={p?.current_stage ?? "concepcao"}>
          {Object.entries(PROJECT_STAGES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Prazo desejado para a primeira versão" htmlFor="target_date">
        <Input id="target_date" name="target_date" type="date" defaultValue={p?.target_date ?? ""} />
      </Field>
      <Field label="Horas por semana disponíveis para o livro" htmlFor="weekly_hours">
        <Input id="weekly_hours" name="weekly_hours" inputMode="decimal" defaultValue={p?.weekly_hours ?? ""} placeholder="Ex.: 6" />
      </Field>
      <Field label="Orçamento disponível (R$)" htmlFor="budget_total" hint="Para revisão, leitura crítica, capa e outros serviços.">
        <Input id="budget_total" name="budget_total" inputMode="decimal" defaultValue={p?.budget_total ?? ""} placeholder="Ex.: 3000" />
      </Field>
      <Field label="Recursos que você já tem" htmlFor="available_resources" hint="Pessoas, ferramentas, fornecedores ou materiais." className="md:col-span-2">
        <Textarea id="available_resources" name="available_resources" rows={3} defaultValue={p?.available_resources ?? ""} />
      </Field>
    </>
  );
}
