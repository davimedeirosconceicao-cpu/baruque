"use client";

import { Button } from "@/components/ui/button";
import { DataBadge } from "@/components/ui/badge";
import { askAssistant, clearAssistantHistory, decideAiSuggestion, type AssistantResult } from "@/lib/actions/assistant";
import { cn } from "@/lib/utils";
import { Check, Loader2, Send, Sparkles, Trash2, X } from "lucide-react";
import { Fragment, useActionState, useEffect, useRef, useState } from "react";

type Msg = { id: string; role: "user" | "assistant"; content: string };
type Sug = { id: string; title: string; rationale: string | null };

const STARTERS = [
  "Estou no ritmo para terminar a primeira versão no prazo?",
  "Quais atividades estão atrasadas e o que faço primeiro?",
  "Sugira personagens secundários coerentes com a premissa.",
];

/** Negrito simples (**texto**) e quebras de linha, sem HTML vindo do modelo. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith("**") && part.endsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : <Fragment key={j}>{part}</Fragment>,
          )}
        </Fragment>
      ))}
    </>
  );
}

export function AssistantPanel({ projectId, enabled, messages, suggestions }: { projectId: string; enabled: boolean; messages: Msg[]; suggestions: Sug[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AssistantResult, FormData>(askAssistant, undefined);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end" });
  }, [open, messages.length, pending, suggestions.length]);

  // Mostra a pergunta enquanto a resposta não chega
  const showSent = pending && sent;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-petroleo-900 px-4 py-3 text-sm font-semibold text-creme shadow-lg ring-1 ring-ouro-400/40 hover:bg-petroleo-800"
        aria-label="Abrir o assistente"
      >
        <Sparkles size={16} className="text-ouro-300" /> Assistente
        {suggestions.length ? <span className="rounded-full bg-ouro-400 px-1.5 text-xs text-petroleo-950">{suggestions.length}</span> : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-petroleo-950/30" onClick={() => setOpen(false)}>
          <aside
            role="dialog"
            aria-label="Assistente da Baruque"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-creme shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 bg-petroleo-900 px-5 py-4 text-creme">
              <div>
                <p className="flex items-center gap-2 font-semibold">
                  <Sparkles size={16} className="text-ouro-300" /> Assistente
                </p>
                <p className="text-xs text-creme/70">Conhece este livro. Só propõe mudanças, nunca altera sozinho.</p>
              </div>
              <div className="flex items-center gap-1">
                {messages.length ? (
                  <form action={clearAssistantHistory}>
                    <input type="hidden" name="project_id" value={projectId} />
                    <button className="rounded-md p-2 text-creme/70 hover:bg-white/10" aria-label="Limpar a conversa" title="Limpar a conversa">
                      <Trash2 size={16} />
                    </button>
                  </form>
                ) : null}
                <button onClick={() => setOpen(false)} className="rounded-md p-2 hover:bg-white/10" aria-label="Fechar">
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!enabled ? (
                <div className="rounded-xl border border-alerta/30 bg-alerta/10 p-4 text-sm text-petroleo-900">
                  O assistente ainda não está ativo nesta instalação. Ele passa a funcionar quando a chave <code>ANTHROPIC_API_KEY</code> for configurada no
                  servidor. O restante da Baruque funciona normalmente.
                </div>
              ) : null}

              {enabled && !messages.length && !showSent ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-cinza">Pergunte sobre o planejamento, o ritmo de escrita ou a história. Algumas ideias:</p>
                  {STARTERS.map((s) => (
                    <button key={s} type="button" onClick={() => setDraft(s)} className="rounded-lg bg-white px-3 py-2 text-left text-sm text-petroleo-900 ring-1 ring-salvia-300 hover:ring-petroleo-600">
                      {s}
                    </button>
                  ))}
                </div>
              ) : null}

              <ul className="flex flex-col gap-3">
                {messages.map((m) => (
                  <li key={m.id} className={cn("max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed", m.role === "user" ? "self-end bg-petroleo-900 text-creme" : "self-start bg-white text-tinta ring-1 ring-salvia-200")}>
                    <Rich text={m.content} />
                  </li>
                ))}
                {showSent ? (
                  <>
                    <li className="max-w-[90%] self-end rounded-2xl bg-petroleo-900 px-4 py-2.5 text-sm text-creme">{sent}</li>
                    <li className="flex items-center gap-2 self-start text-sm text-cinza">
                      <Loader2 size={14} className="animate-spin" /> Pensando…
                    </li>
                  </>
                ) : null}
              </ul>

              {suggestions.length ? (
                <div className="mt-5 flex flex-col gap-2">
                  <p className="text-xs font-bold tracking-[0.14em] text-ouro-500 uppercase">Aguardando a sua decisão</p>
                  {suggestions.map((s) => (
                    <div key={s.id} className="rounded-xl border border-ouro-200 bg-ouro-50 p-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-petroleo-900">{s.title}</p>
                        <DataBadge kind="ia" />
                      </div>
                      {s.rationale ? <p className="mt-1 text-cinza">{s.rationale}</p> : null}
                      <form action={decideAiSuggestion} className="mt-2 flex gap-2">
                        <input type="hidden" name="project_id" value={projectId} />
                        <input type="hidden" name="id" value={s.id} />
                        <Button size="sm" name="decision" value="aceitar">
                          <Check size={14} /> Aprovar
                        </Button>
                        <Button size="sm" variant="ghost" name="decision" value="recusar">
                          Recusar
                        </Button>
                      </form>
                    </div>
                  ))}
                </div>
              ) : null}
              {state?.error && !pending ? <p className="mt-3 text-sm text-perigo" role="alert">{state.error}</p> : null}
              <div ref={end} />
            </div>

            <form
              action={action}
              onSubmit={() => {
                setSent(draft);
                setDraft("");
              }}
              className="flex items-end gap-2 border-t border-salvia-300 bg-white p-3"
            >
              <input type="hidden" name="project_id" value={projectId} />
              <textarea
                name="message"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={2}
                disabled={!enabled || pending}
                placeholder={enabled ? "Escreva a sua pergunta…" : "Assistente desativado"}
                aria-label="Mensagem para o assistente"
                className="flex-1 resize-none rounded-lg border border-salvia-300 px-3 py-2 text-sm focus:border-petroleo-600 focus:ring-2 focus:ring-ouro-400/40 focus:outline-none"
              />
              <Button type="submit" variant="gold" disabled={!enabled || pending || !draft.trim()} aria-label="Enviar">
                {pending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </Button>
            </form>
          </aside>
        </div>
      ) : null}
    </>
  );
}
