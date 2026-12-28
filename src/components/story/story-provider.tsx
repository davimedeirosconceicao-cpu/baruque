"use client";

import type { StoryResult } from "@/lib/actions/story";
import type { StoryData } from "@/lib/story";
import type { StoryEvent } from "@/lib/types";
import { AlertTriangle, X } from "lucide-react";
import { createContext, use, useOptimistic, useState, useTransition, type ReactNode } from "react";
import { ChapterDialog } from "./chapter-dialog";
import { EventDialog } from "./event-dialog";

type Update = (d: StoryData) => StoryData;
export type EventPreset = Partial<Pick<StoryEvent, "title" | "thread_id" | "chapter_id" | "beat">>;
type Open = { type: "event"; id: string | null; preset?: EventPreset } | { type: "chapter"; id: string | null } | null;

type Ctx = {
  projectId: string;
  data: StoryData;
  characters: string[];
  pending: boolean;
  /** Aplica a mudança na tela na hora e confirma no servidor; devolve true se deu certo. */
  run: (action: () => Promise<StoryResult>, optimistic?: Update) => Promise<boolean>;
  editEvent: (id: string | null, preset?: EventPreset) => void;
  editChapter: (id: string | null) => void;
};

const StoryContext = createContext<Ctx | null>(null);

export function useStory() {
  const ctx = use(StoryContext);
  if (!ctx) throw new Error("useStory fora do StoryProvider");
  return ctx;
}

export function StoryProvider({ projectId, data: server, characters, children }: { projectId: string; data: StoryData; characters: string[]; children: ReactNode }) {
  const [data, apply] = useOptimistic(server, (state: StoryData, fn: Update) => fn(state));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Open>(null);

  const run: Ctx["run"] = (action, optimistic) =>
    new Promise((resolve) => {
      setError(null);
      start(async () => {
        if (optimistic) apply(optimistic);
        let failure: string | null = null;
        try {
          failure = (await action()).error ?? null;
        } catch {
          failure = "Não foi possível salvar. Confira sua conexão e tente de novo.";
        }
        start(() => setError(failure));
        resolve(!failure);
      });
    });

  const close = () => {
    setOpen(null);
    setError(null);
  };

  return (
    <StoryContext
      value={{
        projectId,
        data,
        characters,
        pending,
        run,
        editEvent: (id, preset) => setOpen({ type: "event", id, preset }),
        editChapter: (id) => setOpen({ type: "chapter", id }),
      }}
    >
      {children}
      {open?.type === "event" ? <EventDialog key={open.id ?? "novo"} id={open.id} preset={open.preset} error={error} onClose={close} /> : null}
      {open?.type === "chapter" ? <ChapterDialog key={open.id ?? "novo"} id={open.id} error={error} onClose={close} /> : null}
      {error && !open ? (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-lg items-center gap-3 rounded-xl bg-perigo px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <AlertTriangle size={18} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      ) : null}
    </StoryContext>
  );
}
