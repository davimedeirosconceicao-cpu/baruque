"use client";

import { addMoodboardItem } from "@/lib/actions/design";
import { MOOD_CATEGORIES, type MoodCategory } from "@/lib/domain";
import { extractColorsFromFile } from "@/lib/palette";
import type { Pin } from "@/lib/pinterest/board";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Check, Info, Loader2, Pin as PinIcon, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Field, Input, Select } from "../ui/form";

type Board = { title: string | null; pins: Pin[]; board: { pageUrl: string } };

const extFor = (type: string) => (type.includes("png") ? "png" : type.includes("webp") ? "webp" : type.includes("gif") ? "gif" : "jpg");

export function PinterestImport({
  projectId,
  category,
  onDone,
}: {
  projectId: string;
  category: MoodCategory;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [cat, setCat] = useState<MoodCategory>(category);
  const [progress, setProgress] = useState<string | null>(null);
  const [failed, setFailed] = useState(0);

  function close() {
    if (progress) return;
    setOpen(false);
    setBoard(null);
    setError(null);
    setUrl("");
    setFailed(0);
  }

  async function load(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setBoard(null);
    try {
      const r = await fetch(`/api/pinterest?url=${encodeURIComponent(url.trim())}`);
      const json = await r.json();
      if (json.error) setError(json.error);
      else {
        setBoard(json as Board);
        setSelected(new Set((json as Board).pins.map((p) => p.image)));
      }
    } catch {
      setError("Não foi possível consultar o Pinterest agora.");
    } finally {
      setLoading(false);
    }
  }

  function toggle(img: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(img)) n.delete(img);
      else n.add(img);
      return n;
    });
  }

  async function importSelected() {
    if (!board) return;
    const pins = board.pins.filter((p) => selected.has(p.image));
    const supabase = createClient();
    let fails = 0;
    for (const [i, pin] of pins.entries()) {
      setProgress(`Importando ${i + 1} de ${pins.length}…`);
      try {
        const r = await fetch(`/api/pinterest/imagem?src=${encodeURIComponent(pin.image)}`);
        if (!r.ok) throw new Error();
        const blob = await r.blob();
        const path = `${projectId}/pinterest-${crypto.randomUUID()}.${extFor(blob.type)}`;
        const [colors, up] = await Promise.all([
          extractColorsFromFile(blob).catch(() => [] as string[]),
          supabase.storage.from("moodboard").upload(path, blob, { contentType: blob.type, upsert: false }),
        ]);
        if (up.error) throw new Error();
        const res = await addMoodboardItem({
          project_id: projectId,
          kind: "image",
          storage_path: path,
          url: pin.link,
          caption: pin.title ?? (board.title ? `Pinterest: ${board.title}` : "Pin do Pinterest"),
          category: cat,
          colors,
        });
        if (res.error) throw new Error();
      } catch {
        fails++;
      }
    }
    setProgress(null);
    setFailed(fails);
    onDone();
    if (!fails) close();
  }

  if (!open)
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <PinIcon size={16} /> Importar do Pinterest
      </Button>
    );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-petroleo-950/50 p-4" role="dialog" aria-modal="true">
      <Card className="flex max-h-[90vh] w-full max-w-3xl flex-col">
        <CardHeader
          title="Importar pasta do Pinterest"
          description="Cole o link de uma pasta pública. As imagens viram itens do moodboard, com a paleta de cores extraída."
          action={
            <Button size="icon" variant="ghost" onClick={close} aria-label="Fechar" disabled={!!progress}>
              <X size={16} />
            </Button>
          }
        />
        <CardBody className="flex min-h-0 flex-col gap-4 overflow-y-auto">
          <form onSubmit={load} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://br.pinterest.com/usuario/nome-da-pasta/"
              aria-label="Link da pasta do Pinterest"
              autoFocus
            />
            <Button type="submit" disabled={loading || !!progress} className="shrink-0">
              {loading ? <Loader2 size={16} className="animate-spin" /> : null} Ver pins
            </Button>
          </form>
          <p className="flex gap-1.5 text-xs text-cinza">
            <Info size={14} className="mt-px shrink-0" />
            <span>
              Funciona com pastas públicas e com o link do seu perfil. O Pinterest libera os pins mais recentes de cada pasta (até cerca de 25 por vez).
              Pastas secretas não podem ser importadas: para elas, salve as imagens e use &quot;Enviar imagens&quot;.
            </span>
          </p>
          {error ? <p className="rounded-lg bg-alerta/10 px-3 py-2 text-sm text-alerta">{error}</p> : null}
          {failed ? (
            <p className="rounded-lg bg-alerta/10 px-3 py-2 text-sm text-alerta">
              {failed} {failed === 1 ? "imagem não pôde ser importada" : "imagens não puderam ser importadas"}. As demais já estão no
              moodboard.
            </p>
          ) : null}

          {board ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-semibold text-petroleo-900">{board.title ?? "Pasta do Pinterest"}</p>
                  <p className="text-xs text-cinza">
                    {selected.size} de {board.pins.length} pins selecionados ·{" "}
                    <button
                      type="button"
                      className="font-semibold text-petroleo-700 hover:underline"
                      onClick={() =>
                        setSelected(selected.size === board.pins.length ? new Set() : new Set(board.pins.map((p) => p.image)))
                      }
                    >
                      {selected.size === board.pins.length ? "desmarcar todos" : "marcar todos"}
                    </button>
                  </p>
                </div>
                <Field label="Categoria" htmlFor="pin-cat" className="w-56">
                  <Select id="pin-cat" value={cat} onChange={(e) => setCat(e.target.value as MoodCategory)}>
                    {Object.entries(MOOD_CATEGORIES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {board.pins.map((p) => {
                  const on = selected.has(p.image);
                  return (
                    <li key={p.image}>
                      <button
                        type="button"
                        onClick={() => toggle(p.image)}
                        aria-pressed={on}
                        aria-label={p.title ?? "Pin"}
                        className={cn(
                          "relative block aspect-[3/4] w-full overflow-hidden rounded-lg ring-2 transition",
                          on ? "ring-ouro-400" : "opacity-50 ring-transparent",
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                        {on ? (
                          <span className="absolute top-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full bg-ouro-400 text-petroleo-950">
                            <Check size={12} />
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}
        </CardBody>
        {board ? (
          <div className="flex justify-end gap-2 border-t border-salvia-200 px-6 py-4">
            <Button variant="ghost" onClick={close} disabled={!!progress}>
              Cancelar
            </Button>
            <Button onClick={importSelected} disabled={!selected.size || !!progress}>
              {progress ? <Loader2 size={16} className="animate-spin" /> : null}
              {progress ?? `Importar ${selected.size} ${selected.size === 1 ? "imagem" : "imagens"}`}
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
