"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { importChaptersFromManuscript } from "@/lib/actions/manuscript";
import { addBlankChapters, addStoryEvents, placeStoryEvents, reorderChapters, reorderStoryEvents } from "@/lib/actions/story";
import { alignToReading, chapterEvents, chapterLabel, chapterNumbers, eventTitle, numberChapters, outOfChronology } from "@/lib/story";
import type { NarrativeItem, StoryEvent } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { ArrowRightLeft, BookOpen, ChevronDown, ChevronUp, CircleHelp, Download, PenLine, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { EventLabel } from "./event-bits";
import { IconBtn } from "./events-view";
import { ImportOutline } from "./import-outline";
import { useStory } from "./story-provider";

type Drop = { chapter: string | null; before: string | null };

export function ChaptersView({ written, manuscriptChapters, suggested }: { written: Record<string, number>; manuscriptChapters: number; suggested: { count: number; reason: string } | null }) {
  const { projectId, data, run, pending, editChapter } = useStory();
  const { chapters, events } = data;
  const [drag, setDrag] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const flashbacks = useMemo(() => outOfChronology(events, chapters), [events, chapters]);
  const numbers = chapterNumbers(chapters);
  const [aligning, setAligning] = useState(false);
  const loose = chapterEvents(events, null);

  function align() {
    if (!aligning) return setAligning(true);
    setAligning(false);
    const ids = alignToReading(events, chapters);
    const pos = new Map(ids.map((x, i) => [x, i + 1]));
    run(
      () => reorderStoryEvents(projectId, ids),
      (d) => ({ ...d, events: d.events.map((e) => ({ ...e, position: pos.get(e.id) ?? e.position })) }),
    );
  }

  function place(id: string, target: Drop) {
    if (target.before === id) return;
    const ids = chapterEvents(events, target.chapter)
      .map((e) => e.id)
      .filter((x) => x !== id);
    ids.splice(target.before ? ids.indexOf(target.before) : ids.length, 0, id);
    const pos = new Map(ids.map((x, i) => [x, i + 1]));
    run(
      () => placeStoryEvents(projectId, target.chapter, ids),
      (d) => ({ ...d, events: d.events.map((e) => (pos.has(e.id) ? { ...e, chapter_id: target.chapter, chapter_position: pos.get(e.id)! } : e)) }),
    );
  }

  function moveChapter(index: number, by: number) {
    const list = [...chapters];
    const [c] = list.splice(index, 1);
    list.splice(index + by, 0, c);
    run(
      () =>
        reorderChapters(
          projectId,
          list.map((x) => x.id),
        ),
      (d) => ({ ...d, chapters: numberChapters(list) }),
    );
  }

  const zone = (chapter: string | null) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!drag) return;
      e.preventDefault();
      setDrop({ chapter, before: null });
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      if (drag) place(drag, drop?.chapter === chapter ? drop : { chapter, before: null });
      setDrag(null);
      setDrop(null);
    },
  });

  const row = (e: StoryEvent, list: StoryEvent[], i: number) => (
    <li
      key={e.id}
      draggable
      onDragStart={(ev) => {
        ev.dataTransfer.effectAllowed = "move";
        ev.dataTransfer.setData("text/plain", e.id);
        setDrag(e.id);
      }}
      onDragEnd={() => {
        setDrag(null);
        setDrop(null);
      }}
      onDragOver={(ev) => {
        if (!drag) return;
        ev.preventDefault();
        ev.stopPropagation();
        const r = ev.currentTarget.getBoundingClientRect();
        setDrop({ chapter: e.chapter_id, before: ev.clientY < r.top + r.height / 2 ? e.id : (list[i + 1]?.id ?? null) });
      }}
      className={cn(
        "flex cursor-grab items-start gap-2 rounded-lg border border-salvia-200 bg-white px-3 py-2",
        drag === e.id && "opacity-40",
        drag && drop?.before === e.id && "shadow-[0_-3px_0_var(--color-ouro-400)]",
      )}
    >
      <EventLabel event={e} compact flashback={flashbacks.has(e.id)} />
      {/* Alternativa ao arrastar, para celular e teclado */}
      <span className="relative shrink-0 rounded-md p-1 text-cinza hover:bg-salvia has-focus-visible:ring-2 has-focus-visible:ring-ouro-400">
        <ArrowRightLeft size={14} aria-hidden />
        <select
          value={e.chapter_id ?? ""}
          onChange={(ev) => place(e.id, { chapter: ev.target.value || null, before: null })}
          aria-label={`Mover "${eventTitle(e)}" para outro capítulo`}
          title="Mover para outro capítulo"
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        >
          <option value="">Sem capítulo</option>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {chapterLabel(chapters, c.id)}
            </option>
          ))}
        </select>
      </span>
    </li>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => editChapter(null)}>
          <Plus size={16} /> Novo capítulo
        </Button>
        <BlankChapters suggested={suggested} />
        <ImportOutline />
        {manuscriptChapters ? (
          <form action={importChaptersFromManuscript}>
            <input type="hidden" name="project_id" value={projectId} />
            <Button variant="secondary" disabled={pending}>
              <Download size={16} /> Trazer do manuscrito
            </Button>
          </form>
        ) : null}
      </div>
      {suggested && chapters.length < suggested.count ? <p className="-mt-3 text-sm text-cinza">{suggested.reason}</p> : null}

      {flashbacks.size ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-info/10 px-4 py-2.5 text-sm text-petroleo-900">
          <p className="min-w-0 flex-1 basis-72">
            {aligning
              ? "A ordem atual da linha do tempo será trocada pela ordem dos capítulos. Confirma?"
              : `${flashbacks.size === 1 ? "1 evento está" : `${flashbacks.size} eventos estão`} fora da ordem da linha do tempo. Se é um flashback, está certo assim.`}
          </p>
          <span className="flex gap-2">
            {aligning ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => setAligning(false)}>
                Cancelar
              </Button>
            ) : null}
            <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={align}>
              {aligning ? "Confirmar" : "Não é flashback, alinhar"}
            </Button>
          </span>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className={cn("lg:sticky lg:top-6", drag && drop && drop.chapter === null && "ring-2 ring-ouro-400")} {...zone(null)}>
          <CardHeader title={`Sem capítulo (${loose.length})`} description={chapters.length ? "Arraste, ou toque em ⇄, para levar cada um ao seu capítulo." : "Crie os capítulos para distribuir os eventos."} />
          <CardBody className="p-3">
            {loose.length ? (
              <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto lg:max-h-[60vh]">{loose.map((e, i) => row(e, loose, i))}</ul>
            ) : (
              <p className="px-2 py-3 text-sm text-cinza">{events.length ? "Todos os eventos já têm lugar." : "Os eventos que você criar aparecem aqui."}</p>
            )}
          </CardBody>
        </Card>

        {chapters.length ? (
          <ol className="flex min-w-0 flex-col gap-4">
            {chapters.map((c, i) => (
              <ChapterCard
                key={c.id}
                chapter={c}
                index={i}
                number={numbers[i]}
                last={i === chapters.length - 1}
                words={written[c.id]}
                highlighted={drag != null && drop?.chapter === c.id}
                zone={zone(c.id)}
                onMove={(by) => moveChapter(i, by)}
              >
                {chapterEvents(events, c.id).map((e, j, list) => row(e, list, j))}
              </ChapterCard>
            ))}
          </ol>
        ) : (
          <EmptyState icon={<BookOpen size={26} />} title="Nenhum capítulo ainda">
            Crie um por vez, abra vários em branco para ir preenchendo ou cole a lista que você já tem.
          </EmptyState>
        )}
      </div>
    </div>
  );
}

function ChapterCard({
  chapter: c,
  index,
  number,
  last,
  words,
  highlighted,
  zone,
  onMove,
  children,
}: {
  chapter: NarrativeItem;
  index: number;
  number: number | null;
  last: boolean;
  words: number | undefined;
  highlighted: boolean;
  zone: React.ComponentProps<"section">;
  onMove: (by: number) => void;
  children: React.ReactNode[];
}) {
  const { projectId, editChapter, run } = useStory();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <li>
      <Card className={cn(highlighted && "ring-2 ring-ouro-400")} {...zone}>
        <div className="flex items-start gap-3 px-4 pt-4">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums", c.is_open ? "bg-ouro-100 text-ouro-700" : "bg-petroleo-900 text-creme")}>{number ?? "•"}</span>
          <button type="button" onClick={() => editChapter(c.id)} className="group min-w-0 flex-1 text-left">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold break-words text-petroleo-900 group-hover:underline">{c.title}</span>
              {c.is_open ? (
                <Badge tone="gold">
                  <CircleHelp size={12} /> Em aberto
                </Badge>
              ) : null}
              {words ? (
                <Badge tone="success">
                  <PenLine size={11} /> {formatNumber(words)} palavras escritas
                </Badge>
              ) : null}
            </span>
            {c.open_question ? <span className="mt-1 block text-sm text-ouro-700">{c.open_question}</span> : null}
            {c.content ? <span className="mt-1 line-clamp-3 text-sm whitespace-pre-line text-cinza-700">{c.content}</span> : null}
            {c.pov || c.change_note ? (
              <span className="mt-1 block text-xs text-cinza">
                {[c.pov ? `Ponto de vista: ${c.pov}` : null, c.change_note ? `O que muda: ${c.change_note}` : null].filter(Boolean).join(" · ")}
              </span>
            ) : null}
          </button>
          <span className="flex shrink-0">
            <IconBtn label={`Subir "${c.title}"`} disabled={index === 0} onClick={() => onMove(-1)}>
              <ChevronUp size={16} />
            </IconBtn>
            <IconBtn label={`Descer "${c.title}"`} disabled={last} onClick={() => onMove(1)}>
              <ChevronDown size={16} />
            </IconBtn>
          </span>
        </div>
        <div className="p-4 pt-3 sm:pl-16">
          {children.length ? <ul className="mb-2 flex flex-col gap-2">{children}</ul> : null}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!text.trim()) return;
              setSaving(true);
              if (await run(() => addStoryEvents(projectId, { text, threadId: null, chapterId: c.id }))) setText("");
              setSaving(false);
            }}
          >
            <Input
              value={text}
              readOnly={saving}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              enterKeyHint="done"
              aria-label={`Novo evento em "${c.title}"`}
              placeholder="+ evento, informação ou “?”"
              className="h-9 border-dashed bg-transparent"
            />
          </form>
        </div>
      </Card>
    </li>
  );
}

function BlankChapters({ suggested }: { suggested: { count: number } | null }) {
  const { projectId, data, run, pending } = useStory();
  const missing = suggested ? Math.min(100, Math.max(0, suggested.count - data.chapters.length)) : 0;
  const [value, setValue] = useState<string | null>(null);
  const count = value ?? String(missing || 10);
  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => addBlankChapters(projectId, Number(count)))) setValue(null);
      }}
    >
      <Button variant="secondary" disabled={pending}>
        Abrir em branco
      </Button>
      <Input type="number" min={1} max={100} required value={count} onChange={(e) => setValue(e.target.value)} aria-label="Quantos capítulos em branco" className="w-20" />
    </form>
  );
}
