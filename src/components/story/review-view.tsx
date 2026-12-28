"use client";

import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { reviewStory, type ReviewItem } from "@/lib/story";
import { AlertTriangle, CircleCheck, CircleHelp, Lightbulb } from "lucide-react";
import { useMemo } from "react";
import { useStory } from "./story-provider";

export function ReviewView() {
  const { data } = useStory();
  const { issues, questions, stats } = useMemo(() => reviewStory(data), [data]);

  if (!stats.events && !stats.chapters) {
    return (
      <EmptyState icon={<CircleCheck size={26} />} title="Ainda não há o que revisar">
        Adicione eventos e capítulos. Aqui a Baruque mostra as perguntas em aberto e os furos do plano.
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Eventos com capítulo" value={`${stats.placed} de ${stats.events}`} />
        <Stat label="Capítulos definidos" value={`${stats.chaptersReady} de ${stats.chapters}`} />
        <Stat label="Marcos definidos" value={stats.beats ? `${stats.beatsDone} de ${stats.beats}` : "Livre"} />
        <Stat label="Perguntas em aberto" value={String(questions.length)} />
      </dl>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Perguntas em aberto" description="Tudo o que você marcou com “?”. Responda uma por vez." />
          <CardBody className="p-3">
            {questions.length ? <Items items={questions} icon={<CircleHelp size={15} className="mt-0.5 shrink-0 text-ouro-500" />} /> : <p className="px-2 py-3 text-sm text-cinza">Nenhuma pergunta em aberto.</p>}
          </CardBody>
        </Card>
        <div className="flex flex-col gap-6">
          {issues.map((i) => (
            <Card key={i.key}>
              <CardHeader title={`${i.title} (${i.items.length})`} description={i.why} />
              <CardBody className="p-3">
                <Items
                  items={i.items}
                  icon={i.level === "atencao" ? <AlertTriangle size={15} className="mt-0.5 shrink-0 text-alerta" /> : <Lightbulb size={15} className="mt-0.5 shrink-0 text-info" />}
                />
              </CardBody>
            </Card>
          ))}
          {!issues.length ? (
            <EmptyState icon={<CircleCheck size={26} />} title="Nenhum furo encontrado">
              Os eventos têm lugar, a ordem faz sentido e nenhum capítulo está vazio.
            </EmptyState>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-salvia-200 bg-white px-4 py-3">
      <dt className="text-xs text-cinza">{label}</dt>
      <dd className="mt-0.5 text-xl font-bold text-petroleo-900 tabular-nums">{value}</dd>
    </div>
  );
}

function Items({ items, icon }: { items: ReviewItem[]; icon: React.ReactNode }) {
  const { editEvent, editChapter } = useStory();
  return (
    <ul className="flex max-h-96 flex-col overflow-y-auto">
      {items.map((it, i) => {
        const body = (
          <>
            {icon}
            <span className="min-w-0">
              <span className="block text-sm font-medium break-words text-petroleo-900">{it.label}</span>
              {it.detail ? <span className="block text-xs text-cinza-700">{it.detail}</span> : null}
            </span>
          </>
        );
        const open = it.eventId ? () => editEvent(it.eventId!) : it.chapterId ? () => editChapter(it.chapterId!) : null;
        return (
          <li key={i}>
            {open ? (
              <button type="button" onClick={open} className="flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-salvia/60">
                {body}
              </button>
            ) : (
              <span className="flex items-start gap-2.5 px-2 py-2">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
