"use client";

import { AlertTriangle, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function Dialog({ title, error, onClose, children }: { title: string; error?: string | null; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-[var(--radius-card)] bg-white p-0 text-tinta shadow-2xl backdrop:bg-petroleo-950/60"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-salvia bg-white px-5 py-4">
        <h2 className="text-base font-bold text-petroleo-900">{title}</h2>
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-cinza hover:bg-salvia" aria-label="Fechar">
          <X size={18} />
        </button>
      </div>
      {error ? (
        <p role="alert" className="mx-5 mt-4 flex items-center gap-2 rounded-lg bg-perigo/10 px-3 py-2 text-sm font-semibold text-perigo">
          <AlertTriangle size={15} className="shrink-0" /> {error}
        </p>
      ) : null}
      <div className="p-5">{children}</div>
    </dialog>
  );
}

/** O "?" do autor: marca que ainda falta decidir algo e guarda a pergunta. */
export function OpenField({ open, onToggle, question, onQuestion }: { open: boolean; onToggle: (v: boolean) => void; question: string; onQuestion: (v: string) => void }) {
  return (
    <div className={`rounded-lg border p-3 ${open ? "border-ouro-400 bg-ouro-50" : "border-salvia-300"}`}>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-petroleo-900">
        <input type="checkbox" checked={open} onChange={(e) => onToggle(e.target.checked)} className="size-4 accent-ouro-500" />
        Ainda não sei tudo (?)
      </label>
      {open ? (
        <input
          value={question}
          onChange={(e) => onQuestion(e.target.value)}
          maxLength={1000}
          aria-label="O que falta descobrir"
          placeholder="O que falta descobrir? Ex.: quem entrega a carta para ele?"
          className="mt-2.5 h-10 w-full rounded-lg border border-salvia-300 bg-white px-3 text-sm focus:border-petroleo-600 focus:outline-none"
        />
      ) : null}
    </div>
  );
}
