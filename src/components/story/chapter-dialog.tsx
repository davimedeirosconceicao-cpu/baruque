"use client";

import { Button } from "@/components/ui/button";
import { ComboInput, Field, Input, Textarea } from "@/components/ui/form";
import { deleteStoryChapter, saveStoryChapter, type ChapterInput } from "@/lib/actions/story";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, OpenField } from "./dialog";
import { useStory } from "./story-provider";

export function ChapterDialog({ id, error, onClose }: { id: string | null; error: string | null; onClose: () => void }) {
  const { projectId, data, characters, run, pending } = useStory();
  const current = data.chapters.find((c) => c.id === id);
  const [form, setForm] = useState<ChapterInput>(() => ({
    title: current?.title ?? "",
    content: current?.content ?? "",
    is_open: current?.is_open ?? false,
    open_question: current?.open_question ?? "",
    pov: current?.pov ?? "",
    change_note: current?.change_note ?? "",
  }));
  const set = (patch: Partial<ChapterInput>) => setForm((f) => ({ ...f, ...patch }));
  const [confirming, setConfirming] = useState(false);
  const inside = data.events.filter((e) => id && e.chapter_id === id).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => saveStoryChapter(projectId, id, form))) onClose();
  }

  return (
    <Dialog title={id ? "Editar capítulo" : "Novo capítulo"} error={error} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Título" htmlFor="ch-title">
          <Input id="ch-title" autoFocus maxLength={300} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Se ainda não tem nome, deixe em branco" />
        </Field>
        <OpenField open={form.is_open} onToggle={(v) => set({ is_open: v })} question={form.open_question ?? ""} onQuestion={(v) => set({ open_question: v })} />
        <Field label="O que será desenvolvido" htmlFor="ch-content">
          <Textarea id="ch-content" rows={4} maxLength={5000} value={form.content ?? ""} onChange={(e) => set({ content: e.target.value })} placeholder="Ex.: a amizade entre Ana e Elias, e a dúvida dele sobre o chamado" />
        </Field>
        <Field label="O que muda até o fim do capítulo" htmlFor="ch-change" hint="Se nada muda, talvez o capítulo possa se juntar a outro.">
          <Input id="ch-change" maxLength={1000} value={form.change_note ?? ""} onChange={(e) => set({ change_note: e.target.value })} placeholder="Ex.: Elias começa confiante e termina com medo" />
        </Field>
        <Field label="Ponto de vista" htmlFor="ch-pov" hint={characters.length ? undefined : "Os personagens da Organização narrativa aparecem aqui como sugestão."}>
          <ComboInput id="ch-pov" maxLength={200} options={Array.from(new Set(characters))} value={form.pov ?? ""} onChange={(e) => set({ pov: e.target.value })} placeholder="Quem conduz o capítulo" />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-salvia pt-4">
          {id ? (
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={async () => {
                if (!confirming) return setConfirming(true);
                if (await run(() => deleteStoryChapter(projectId, id))) onClose();
              }}
            >
              <Trash2 size={15} /> {confirming ? "Confirmar exclusão" : "Excluir"}
            </Button>
          ) : (
            <span />
          )}
          <Button disabled={pending}>{pending ? "Salvando…" : "Salvar capítulo"}</Button>
          {confirming ? (
            <p className="w-full text-sm text-cinza">
              O texto deste capítulo no plano será apagado.{inside ? ` Os ${inside} evento(s) dele voltam para “sem capítulo”.` : ""} O manuscrito não é alterado.
            </p>
          ) : null}
        </div>
      </form>
    </Dialog>
  );
}
