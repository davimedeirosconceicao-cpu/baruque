"use client";

import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/form";
import { addStoryEvents, deleteStoryThread, reorderStoryEvents, saveStoryThread, setStoryStructure } from "@/lib/actions/story";
import { byStoryOrder, chapterLabel, eventTitle, getStructure, nextBeat, STRUCTURES, THREAD_COLORS, THREAD_IDEAS } from "@/lib/story";
import type { StoryThread } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, GripVertical, Plus, Trash2, Waypoints } from "lucide-react";
import { useState } from "react";
import { EventLabel, ThreadDot } from "./event-bits";
import { ImportOutline } from "./import-outline";
import { useStory } from "./story-provider";

export function EventsView() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-6">
        <QuickAdd />
        <EventList />
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Beats />
        <Threads />
      </div>
    </div>
  );
}

function QuickAdd() {
  const { projectId, data, run, pending } = useStory();
  const [text, setText] = useState("");
  const [thread, setThread] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    if (await run(() => addStoryEvents(projectId, { text, threadId: thread || null, chapterId: null }))) setText("");
  }

  return (
    <Card>
      <CardHeader title="O que você já sabe da história?" description="Um evento por linha. Não sabe algo? Escreva a dúvida com “?”, que ela vira uma pergunta em aberto." />
      <CardBody>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
            }}
            aria-label="Novos eventos, um por linha"
            placeholder={"Elias encontra o mapa\nInfo: o rei sabia de tudo\nQuem trai o grupo?"}
          />
          <div className="flex flex-wrap items-center gap-3">
            {data.threads.length ? (
              <Select value={thread} onChange={(e) => setThread(e.target.value)} aria-label="Trama dos novos eventos" className="w-auto max-w-56">
                <option value="">Sem trama</option>
                {data.threads.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            ) : null}
            <Button disabled={pending || !text.trim()}>
              <Plus size={16} /> Adicionar
            </Button>
            <ImportOutline />
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function EventList() {
  const { projectId, data, run } = useStory();
  const [filter, setFilter] = useState("todos");
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const all = [...data.events].sort(byStoryOrder);
  const open = all.filter((e) => e.is_open).length;
  const loose = all.filter((e) => !e.chapter_id).length;
  const list = all.filter((e) => (filter === "todos" ? true : filter === "abertos" ? e.is_open : filter === "soltos" ? !e.chapter_id : e.thread_id === filter));

  if (!all.length) {
    return (
      <EmptyState icon={<Waypoints size={26} />} title="Comece pelos eventos">
        Escreva acima o que já sabe, em qualquer ordem. Se quiser um caminho, comece pelo fim da história e volte perguntando o que precisa acontecer antes.
      </EmptyState>
    );
  }

  // Move na lista completa, mesmo com filtro: `before` é o evento que ficará logo depois
  function move(id: string, before: string | null) {
    if (id === before) return;
    const ids = all.map((e) => e.id).filter((x) => x !== id);
    ids.splice(before ? ids.indexOf(before) : ids.length, 0, id);
    const pos = new Map(ids.map((x, i) => [x, i + 1]));
    run(
      () => reorderStoryEvents(projectId, ids),
      (d) => ({ ...d, events: d.events.map((e) => ({ ...e, position: pos.get(e.id) ?? e.position })) }),
    );
  }

  const chips = [
    { key: "todos", label: `Todos (${all.length})` },
    ...(open ? [{ key: "abertos", label: `Em aberto (${open})` }] : []),
    ...(loose ? [{ key: "soltos", label: `Sem capítulo (${loose})` }] : []),
    ...data.threads.map((t) => ({ key: t.id, label: t.name })),
  ];

  return (
    <Card>
      <CardHeader title="Linha do tempo da história" description="Na ordem em que as coisas acontecem. A ordem em que o leitor descobre fica nos capítulos." />
      <div className="flex flex-wrap gap-1.5 border-b border-salvia px-5 py-3" role="group" aria-label="Filtrar eventos">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={filter === c.key}
            onClick={() => setFilter(c.key)}
            className={cn("rounded-full px-3 py-1 text-xs font-semibold", filter === c.key ? "bg-petroleo-900 text-creme" : "bg-salvia text-petroleo-800 hover:bg-salvia-200")}
          >
            {c.label}
          </button>
        ))}
      </div>
      <ol
        className="flex flex-col divide-y divide-salvia"
        onDragOver={(e) => drag && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (drag) move(drag, over);
          setDrag(null);
          setOver(null);
        }}
      >
        {list.map((e, i) => {
          return (
            <li
              key={e.id}
              draggable
              onDragStart={(ev) => {
                ev.dataTransfer.effectAllowed = "move";
                ev.dataTransfer.setData("text/plain", e.id);
                setDrag(e.id);
              }}
              onDragOver={(ev) => {
                const r = ev.currentTarget.getBoundingClientRect();
                setOver(ev.clientY < r.top + r.height / 2 ? e.id : (list[i + 1]?.id ?? null));
              }}
              onDragEnd={() => {
                setDrag(null);
                setOver(null);
              }}
              className={cn("flex items-start gap-2.5 px-3 py-3 sm:px-4", drag === e.id && "opacity-40", drag && over === e.id && "shadow-[inset_0_2px_0_var(--color-ouro-400)]")}
            >
              <GripVertical size={16} className="mt-0.5 hidden shrink-0 cursor-grab text-salvia-300 sm:block" aria-hidden />
              <EventLabel event={e} />
              <span className={cn("hidden max-w-44 shrink-0 truncate pt-0.5 text-xs sm:block", e.chapter_id ? "text-cinza-700" : "text-cinza italic")}>{chapterLabel(data.chapters, e.chapter_id)}</span>
              <span className="flex shrink-0">
                <IconBtn label={`Mover "${eventTitle(e)}" para cima`} disabled={i === 0} onClick={() => move(e.id, list[i - 1].id)}>
                  <ChevronUp size={16} />
                </IconBtn>
                <IconBtn label={`Mover "${eventTitle(e)}" para baixo`} disabled={i === list.length - 1} onClick={() => move(e.id, all[all.findIndex((x) => x.id === list[i + 1].id) + 1]?.id ?? null)}>
                  <ChevronDown size={16} />
                </IconBtn>
              </span>
            </li>
          );
        })}
        {!list.length ? <li className="px-5 py-6 text-center text-sm text-cinza">Nenhum evento neste filtro.</li> : null}
      </ol>
    </Card>
  );
}

export function IconBtn({ label, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className={cn("rounded-md p-1 text-cinza hover:bg-salvia hover:text-petroleo-900 disabled:opacity-25", className)} {...props} />;
}

function Beats() {
  const { projectId, data, run, editEvent } = useStory();
  const structure = getStructure(data.structure);
  const next = nextBeat(structure, data.events);
  return (
    <Card>
      <CardHeader title="Marcos da história" description="Um apoio opcional para achar o que falta. Mude ou desligue quando quiser." />
      <CardBody>
        <Select
          aria-label="Estrutura de apoio"
          value={structure?.key ?? ""}
          onChange={(e) => {
            const key = e.target.value || null;
            run(
              () => setStoryStructure(projectId, key),
              (d) => ({ ...d, structure: key }),
            );
          }}
        >
          <option value="">Livre, sem marcos</option>
          {STRUCTURES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </Select>
        {structure ? (
          <>
            <p className="mt-2 text-xs text-cinza">{structure.description}</p>
            <ol className="mt-3 flex flex-col">
              {structure.beats.map((b) => {
                const hits = data.events.filter((e) => e.beat === b.key);
                return (
                  <li key={b.key} className={cn("border-l-2 py-2 pl-3", hits.length ? "border-petroleo-700" : next?.key === b.key ? "border-ouro-400" : "border-salvia-300")}>
                    <p className="flex items-baseline justify-between gap-2 text-sm font-semibold text-petroleo-900">
                      {b.label}
                      <span className="text-xs font-normal text-cinza tabular-nums">{b.from === b.to ? `~${b.from}%` : `${b.from}–${b.to}%`}</span>
                    </p>
                    {hits.length ? (
                      hits.map((e) => (
                        <button key={e.id} type="button" onClick={() => editEvent(e.id)} className="block text-left text-sm text-cinza-700 hover:underline">
                          {eventTitle(e)}
                          {e.is_open ? " (?)" : ""}
                        </button>
                      ))
                    ) : (
                      <>
                        <p className="text-xs text-cinza">{b.hint}</p>
                        <button type="button" onClick={() => editEvent(null, { beat: b.key })} className="mt-1 text-xs font-semibold text-petroleo-600 hover:underline">
                          {next?.key === b.key ? "Definir agora (próximo passo sugerido)" : "Definir"}
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        ) : null}
      </CardBody>
    </Card>
  );
}

function Threads() {
  const { projectId, data, run, pending } = useStory();
  const [name, setName] = useState("");
  const ideas = THREAD_IDEAS.filter((i) => !data.threads.some((t) => t.name.toLowerCase() === i.toLowerCase()));
  const add = async (n: string) => {
    if (n.trim() && (await run(() => saveStoryThread(projectId, null, { name: n })))) setName("");
  };
  return (
    <Card>
      <CardHeader title="Tramas" description="Os fios que correm pelo livro. Cada um vira uma coluna no Mapa da trama." />
      <CardBody className="flex flex-col gap-3">
        {data.threads.length ? (
          <ul className="flex flex-col gap-1">
            {data.threads.map((t) => (
              <ThreadRow key={t.id} thread={t} />
            ))}
          </ul>
        ) : null}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add(name);
          }}
        >
          <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Nova trama" aria-label="Nova trama" />
          <Button size="icon" className="h-10 w-10 shrink-0" disabled={pending || !name.trim()} aria-label="Adicionar trama">
            <Plus size={16} />
          </Button>
        </form>
        {ideas.length && data.threads.length < 4 ? (
          <div className="flex flex-wrap gap-1.5">
            {ideas.map((i) => (
              <button key={i} type="button" disabled={pending} onClick={() => add(i)} className="rounded-full border border-dashed border-salvia-300 px-2.5 py-1 text-xs text-cinza-700 hover:bg-salvia disabled:opacity-50">
                + {i}
              </button>
            ))}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function ThreadRow({ thread }: { thread: StoryThread }) {
  const { projectId, data, run, pending } = useStory();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(thread.name);
  const [color, setColor] = useState(thread.color);
  const count = data.events.filter((e) => e.thread_id === thread.id).length;
  if (!editing) {
    return (
      <li>
        <button type="button" onClick={() => setEditing(true)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-salvia/60" title="Editar trama">
          <ThreadDot color={thread.color} />
          <span className="min-w-0 flex-1 truncate font-medium text-petroleo-900">{thread.name}</span>
          <span className="text-xs text-cinza">{count === 1 ? "1 evento" : `${count} eventos`}</span>
        </button>
      </li>
    );
  }
  return (
    <li className="rounded-lg border border-salvia-300 p-2.5">
      <form
        className="flex flex-col gap-2.5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => saveStoryThread(projectId, thread.id, { name, color }))) setEditing(false);
        }}
      >
        <Input autoFocus value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Nome da trama" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cor">
          {THREAD_COLORS.map((c, i) => (
            <button key={c} type="button" aria-label={`Cor ${i + 1}`} aria-pressed={c === color} onClick={() => setColor(c)} className={cn("size-6 rounded-full", c === color && "ring-2 ring-petroleo-900 ring-offset-2")} style={{ background: c }} />
          ))}
        </div>
        <div className="flex items-center justify-between">
          <button type="button" disabled={pending} onClick={() => run(() => deleteStoryThread(projectId, thread.id))} className="flex items-center gap-1 text-xs font-semibold text-perigo hover:underline" title="Os eventos continuam, sem trama">
            <Trash2 size={13} /> Excluir trama
          </button>
          <Button size="sm" disabled={pending || !name.trim()}>
            Salvar
          </Button>
        </div>
      </form>
    </li>
  );
}
