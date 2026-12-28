"use client";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { importOutline } from "@/lib/actions/story";
import { eventTitle, parseOutline, type ParsedEvent } from "@/lib/story";
import { ClipboardPaste } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Dialog } from "./dialog";
import { useStory } from "./story-provider";

const EXAMPLE = `Capítulo 1: O chamado
Elias recebe a carta
Info: a carta não tem remetente

Capítulo 2: ?
Desenvolver: amizade com Ana
Quem conta a verdade para ele?`;

export function ImportOutline({ variant = "secondary" }: { variant?: "secondary" | "gold" }) {
  const { projectId, run, pending } = useStory();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const deferred = useDeferredValue(text);
  const preview = useMemo(() => parseOutline(deferred), [deferred]);
  const count = preview.loose.length + preview.chapters.reduce((s, c) => s + c.events.length, 0);
  const empty = !count && !preview.chapters.length;
  const close = () => {
    setOpen(false);
    setFailed(false);
  };

  return (
    <>
      <Button type="button" variant={variant} onClick={() => setOpen(true)}>
        <ClipboardPaste size={16} /> Colar meu planejamento
      </Button>
      {open ? (
        <Dialog title="Colar meu planejamento" error={failed ? "Não foi possível importar. Tente de novo." : null} onClose={close}>
          <p className="text-sm text-cinza-700">
            Cole do jeito que você já anota. Uma linha que começa com “Capítulo 1” abre um capítulo, e cada linha abaixo vira um evento dele. Use “?” no que ainda não sabe. Nada do que já existe é apagado.
          </p>
          <Textarea className="mt-3 font-mono" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} aria-label="Seu planejamento" autoFocus />
          {!empty ? (
            <div className="mt-4 rounded-lg border border-salvia-300 bg-creme p-4 text-sm">
              <p className="font-semibold text-petroleo-900">
                Vou criar {preview.chapters.length} capítulo(s) e {count} evento(s)
              </p>
              <div className="mt-2 flex max-h-56 flex-col gap-2 overflow-y-auto">
                {preview.loose.length ? <PreviewGroup title="Sem capítulo" events={preview.loose} /> : null}
                {preview.chapters.map((c, i) => (
                  <PreviewGroup key={i} title={`${c.title}${c.is_open ? " (?)" : ""}`} events={c.events} />
                ))}
              </div>
            </div>
          ) : null}
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              disabled={pending || empty}
              onClick={async () => {
                setFailed(false);
                if (await run(() => importOutline(projectId, text))) {
                  setText("");
                  close();
                } else setFailed(true);
              }}
            >
              {pending ? "Importando…" : "Importar"}
            </Button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}

function PreviewGroup({ title, events }: { title: string; events: ParsedEvent[] }) {
  return (
    <div>
      <p className="font-semibold text-petroleo-800">{title}</p>
      <ul className="list-disc pl-5 text-cinza-700">
        {events.map((e, i) => (
          <li key={i}>
            {eventTitle(e)}
            {e.is_open ? <span className="font-bold text-ouro-700"> (?)</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
