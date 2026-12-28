"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { deleteStoryEvent, saveStoryEvent, type EventInput } from "@/lib/actions/story";
import { STORY_EVENT_KINDS, type StoryEventKind } from "@/lib/domain";
import { byStoryOrder, chapterLabel, eventTitle, getStructure } from "@/lib/story";
import { cn } from "@/lib/utils";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, OpenField } from "./dialog";
import { useStory, type EventPreset } from "./story-provider";

const KIND_HINTS: Record<StoryEventKind, string> = {
  evento: "Algo acontece e muda a história.",
  informacao: "Algo que o leitor descobre, ou uma pista.",
  desenvolvimento: "Um personagem, relação ou tema cresce.",
};

export function EventDialog({ id, preset, error, onClose }: { id: string | null; preset?: EventPreset; error: string | null; onClose: () => void }) {
  const { projectId, data, run, pending } = useStory();
  const current = data.events.find((e) => e.id === id);
  const structure = getStructure(data.structure);
  const [form, setForm] = useState<EventInput>(() => ({
    title: current ? (current.title === "?" ? "" : current.title) : (preset?.title ?? ""),
    description: current?.description ?? "",
    kind: current?.kind ?? "evento",
    is_open: current?.is_open ?? false,
    open_question: current?.open_question ?? "",
    thread_id: current?.thread_id ?? preset?.thread_id ?? null,
    beat: current?.beat ?? preset?.beat ?? null,
    story_time: current?.story_time ?? "",
    chapter_id: current?.chapter_id ?? preset?.chapter_id ?? null,
    requires: data.links.filter((l) => l.event_id === id).map((l) => l.requires_id),
  }));
  const set = (patch: Partial<EventInput>) => setForm((f) => ({ ...f, ...patch }));
  const [confirming, setConfirming] = useState(false);
  const others = data.events.filter((e) => e.id !== id).sort(byStoryOrder);
  const available = others.filter((e) => !form.requires.includes(e.id));
  const beat = structure?.beats.find((b) => b.key === form.beat);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => saveStoryEvent(projectId, id, form))) onClose();
  }

  return (
    <Dialog title={id ? "Editar evento" : "Novo evento"} error={error} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="O que acontece" htmlFor="ev-title" hint={form.title ? undefined : "Se ainda não sabe, deixe em branco: ele fica guardado com um “?”."}>
          <Input id="ev-title" autoFocus maxLength={300} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex.: Elias descobre que o mapa é falso" />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-petroleo-900">Tipo</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.entries(STORY_EVENT_KINDS) as [StoryEventKind, string][]).map(([k, label]) => (
              <label
                key={k}
                className={cn(
                  "cursor-pointer rounded-lg border px-3 py-2 has-focus-visible:ring-2 has-focus-visible:ring-ouro-400",
                  form.kind === k ? "border-petroleo-800 bg-petroleo-900 text-creme" : "border-salvia-300 hover:bg-salvia/60",
                )}
              >
                <input type="radio" name="kind" value={k} checked={form.kind === k} onChange={() => set({ kind: k })} className="sr-only" />
                <span className="block text-sm font-semibold">{label}</span>
                <span className={cn("block text-xs", form.kind === k ? "text-creme/75" : "text-cinza")}>{KIND_HINTS[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <OpenField open={form.is_open} onToggle={(v) => set({ is_open: v })} question={form.open_question ?? ""} onQuestion={(v) => set({ open_question: v })} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Trama" htmlFor="ev-thread">
            <Select id="ev-thread" value={form.thread_id ?? ""} onChange={(e) => set({ thread_id: e.target.value || null })}>
              <option value="">Sem trama</option>
              {data.threads.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Capítulo" htmlFor="ev-chapter" hint="Onde o leitor encontra este evento.">
            <Select id="ev-chapter" value={form.chapter_id ?? ""} onChange={(e) => set({ chapter_id: e.target.value || null })}>
              <option value="">Ainda sem capítulo</option>
              {data.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {chapterLabel(data.chapters, c.id)}
                </option>
              ))}
            </Select>
          </Field>
          {structure ? (
            <Field label="Marco da estrutura" htmlFor="ev-beat" hint={beat?.hint}>
              <Select id="ev-beat" value={beat ? beat.key : ""} onChange={(e) => set({ beat: e.target.value || null })}>
                <option value="">Nenhum</option>
                {structure.beats.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Quando acontece na história" htmlFor="ev-time">
            <Input id="ev-time" maxLength={200} value={form.story_time ?? ""} onChange={(e) => set({ story_time: e.target.value })} placeholder="Ex.: três dias depois do incêndio" />
          </Field>
        </div>

        <Field label="Detalhes" htmlFor="ev-desc">
          <Textarea id="ev-desc" rows={3} maxLength={5000} value={form.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder="Por que acontece? O que muda depois?" />
        </Field>

        {others.length ? (
          <Field label="Precisa acontecer antes" htmlFor="ev-requires" hint="As pistas, encontros ou decisões que tornam este evento possível. A Revisão avisa se algum vier depois.">
            {form.requires.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {form.requires.map((r) => {
                  const e = data.events.find((x) => x.id === r);
                  return e ? (
                    <li key={r}>
                      <button
                        type="button"
                        onClick={() => set({ requires: form.requires.filter((x) => x !== r) })}
                        className="rounded-full bg-salvia px-3 py-1 text-left text-sm text-petroleo-900 hover:bg-salvia-200"
                        aria-label={`Remover ${eventTitle(e)}`}
                      >
                        {eventTitle(e)} ×
                      </button>
                    </li>
                  ) : null;
                })}
              </ul>
            ) : null}
            <Select id="ev-requires" value="" onChange={(e) => e.target.value && set({ requires: [...form.requires, e.target.value] })}>
              <option value="">Escolher um evento…</option>
              {available.map((e) => (
                <option key={e.id} value={e.id}>
                  {eventTitle(e)}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}

        <div className="flex flex-wrap justify-between gap-3 border-t border-salvia pt-4">
          {id ? (
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={async () => {
                if (!confirming) return setConfirming(true);
                if (await run(() => deleteStoryEvent(projectId, id))) onClose();
              }}
            >
              <Trash2 size={15} /> {confirming ? "Confirmar exclusão" : "Excluir"}
            </Button>
          ) : (
            <span />
          )}
          <Button disabled={pending}>{pending ? "Salvando…" : "Salvar evento"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
