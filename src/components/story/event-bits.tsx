"use client";

import { Badge } from "@/components/ui/badge";
import { eventTitle, getStructure } from "@/lib/story";
import type { StoryEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CircleHelp, Eye, Flag, History, Sprout, Zap } from "lucide-react";
import { useStory } from "./story-provider";

const ICONS = { evento: Zap, informacao: Eye, desenvolvimento: Sprout } as const;
const NAMES = { evento: "Evento-chave", informacao: "Informação-chave", desenvolvimento: "Desenvolvimento" } as const;

export function ThreadDot({ color, className }: { color: string | undefined; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-full", className)} style={{ background: color ?? "var(--color-salvia-300)" }} />;
}

/** Título clicável do evento, com tipo, dúvida, marco e salto no tempo. */
export function EventLabel({ event, flashback, compact }: { event: StoryEvent; flashback?: boolean; compact?: boolean }) {
  const { data, editEvent } = useStory();
  const Icon = ICONS[event.kind];
  const thread = data.threads.find((t) => t.id === event.thread_id);
  const beat = getStructure(data.structure)?.beats.find((b) => b.key === event.beat);
  return (
    <button type="button" onClick={() => editEvent(event.id)} className="group min-w-0 flex-1 text-left">
      <span className="flex items-start gap-2">
        <Icon size={14} className="mt-[3px] shrink-0" style={{ color: thread?.color ?? "var(--color-cinza)" }} aria-label={NAMES[event.kind]} />
        <span className={cn("min-w-0 text-sm break-words group-hover:underline", event.title === "?" ? "text-cinza italic" : "font-medium text-petroleo-900")}>{eventTitle(event)}</span>
        {event.is_open ? <CircleHelp size={15} className="mt-0.5 shrink-0 text-ouro-500" aria-label="Em aberto" /> : null}
      </span>
      {(!compact && (thread || event.story_time || event.open_question)) || beat || flashback ? (
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 pl-[22px] text-xs text-cinza">
          {beat ? (
            <Badge tone="gold" className="text-[11px]">
              <Flag size={10} /> {beat.label}
            </Badge>
          ) : null}
          {flashback ? (
            <Badge tone="info" className="text-[11px]">
              <History size={10} /> Fora da cronologia
            </Badge>
          ) : null}
          {!compact && thread ? (
            <span className="flex items-center gap-1.5">
              <ThreadDot color={thread.color} /> {thread.name}
            </span>
          ) : null}
          {!compact && event.story_time ? <span>{event.story_time}</span> : null}
          {!compact && event.open_question ? <span className="text-ouro-700">{event.open_question}</span> : null}
        </span>
      ) : null}
    </button>
  );
}
