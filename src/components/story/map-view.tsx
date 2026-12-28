"use client";

import { Card, EmptyState } from "@/components/ui/card";
import { chapterEvents, chapterLabel, outOfChronology } from "@/lib/story";
import type { StoryEvent } from "@/lib/types";
import { CircleHelp, Grid3x3, Plus } from "lucide-react";
import { useMemo } from "react";
import { EventLabel, ThreadDot } from "./event-bits";
import { useStory } from "./story-provider";

/** Grade de capítulos por tramas: mostra o ritmo de cada fio e onde ele some. */
export function MapView() {
  const { data, editChapter, editEvent } = useStory();
  const { events, chapters, threads } = data;
  const flashbacks = useMemo(() => outOfChronology(events, chapters), [events, chapters]);
  const loose = chapterEvents(events, null);
  const columns = [...threads.map((t) => ({ id: t.id as string | null, name: t.name, color: t.color as string | undefined })), ...(events.some((e) => !e.thread_id) || !threads.length ? [{ id: null, name: "Sem trama", color: undefined }] : [])];

  if (!chapters.length) {
    return (
      <EmptyState icon={<Grid3x3 size={26} />} title="O mapa aparece quando houver capítulos">
        Cada linha será um capítulo e cada coluna, uma trama do livro.
      </EmptyState>
    );
  }

  const cell = (list: StoryEvent[], chapterId: string | null, threadId: string | null, label: string) => {
    const here = list.filter((e) => e.thread_id === threadId);
    return (
      <td key={threadId ?? "nenhuma"} className="group/cell border-l border-salvia p-2 align-top">
        <div className="flex flex-col gap-2">
          {here.map((e) => (
            <EventLabel key={e.id} event={e} compact flashback={flashbacks.has(e.id)} />
          ))}
          <button
            type="button"
            onClick={() => editEvent(null, { chapter_id: chapterId, thread_id: threadId })}
            aria-label={`Adicionar evento: ${label}`}
            className="flex h-6 items-center justify-center rounded-md border border-dashed border-salvia-200 text-salvia-300 transition-colors hover:border-petroleo-600 hover:text-petroleo-700 focus-visible:text-petroleo-700"
          >
            <Plus size={13} />
          </button>
        </div>
      </td>
    );
  };

  return (
    <Card className="overflow-hidden">
      <div className="max-h-[75vh] overflow-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth: 180 + columns.length * 200 }}>
          <caption className="sr-only">Eventos por capítulo e trama</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 w-36 min-w-36 border-b border-salvia-300 bg-creme px-3 py-2.5 text-xs font-bold text-petroleo-900 sm:w-48 sm:min-w-48">
                Capítulo
              </th>
              {columns.map((c) => (
                <th key={c.id ?? "nenhuma"} scope="col" className="sticky top-0 z-10 min-w-48 border-b border-l border-salvia-300 bg-creme px-3 py-2.5 text-xs font-bold text-petroleo-900">
                  <span className="flex items-center gap-2">
                    <ThreadDot color={c.color} /> {c.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chapters.map((c) => {
              const list = chapterEvents(events, c.id);
              return (
                <tr key={c.id} className="border-b border-salvia">
                  <th scope="row" className="sticky left-0 z-10 bg-white p-3 align-top font-normal">
                    <button type="button" onClick={() => editChapter(c.id)} className="text-left text-sm hover:underline">
                      <span className="font-medium break-words text-petroleo-900">{chapterLabel(chapters, c.id)}</span>
                      {c.is_open ? <CircleHelp size={14} className="ml-1 inline text-ouro-500" aria-label="Em aberto" /> : null}
                    </button>
                    {c.pov ? <span className="block text-xs text-cinza">{c.pov}</span> : null}
                  </th>
                  {columns.map((t) => cell(list, c.id, t.id, `${c.title}, ${t.name}`))}
                </tr>
              );
            })}
            {loose.length ? (
              <tr className="bg-ouro-50">
                <th scope="row" className="sticky left-0 z-10 bg-ouro-50 p-3 align-top text-sm font-semibold text-ouro-700">
                  Sem capítulo
                </th>
                {columns.map((t) => cell(loose, null, t.id, `sem capítulo, ${t.name}`))}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
