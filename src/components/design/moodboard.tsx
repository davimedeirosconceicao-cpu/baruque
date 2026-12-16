"use client";

import { addMoodboardItem, deleteMoodboardItem, reorderMoodboard, updateMoodboardItem } from "@/lib/actions/design";
import { updateVisualIdentity } from "@/lib/actions/projects";
import { MOOD_CATEGORIES, type MoodCategory } from "@/lib/domain";
import { extractColorsFromFile, mergePalettes } from "@/lib/palette";
import { createClient } from "@/lib/supabase/client";
import type { MoodboardItem, Project, VisualIdentity } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  ImagePlus,
  LayoutGrid,
  Link2,
  Loader2,
  NotebookPen,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { DataBadge } from "../ui/badge";
import { PinterestImport } from "./pinterest-import";
import { Button } from "../ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "../ui/card";
import { Field, Input, Select, Textarea } from "../ui/form";

const MAX_BYTES = 10 * 1024 * 1024;

export function Moodboard({
  project,
  items: initial,
  signedUrls,
}: {
  project: Project;
  items: MoodboardItem[];
  signedUrls: Record<string, string>;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [filter, setFilter] = useState<MoodCategory | "todas">("todas");
  const [view, setView] = useState<"organizar" | "composicao">("organizar");
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const dragId = useRef<string | null>(null);

  // Mantém a lista local em sincronia quando o servidor devolve novos itens
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setItems(initial);
  }

  const shown = filter === "todas" ? items : items.filter((i) => i.category === filter);
  const extracted = useMemo(() => mergePalettes(items.flatMap((i) => i.colors), 6), [items]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const supabase = createClient();
    const list = Array.from(files);
    for (const [n, file] of list.entries()) {
      if (!file.type.startsWith("image/")) {
        setError(`"${file.name}" não é uma imagem.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" tem mais de 10 MB.`);
        continue;
      }
      setUploading(`Enviando ${n + 1} de ${list.length}…`);
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${project.id}/${crypto.randomUUID()}.${ext}`;
      const [colors, upload] = await Promise.all([
        extractColorsFromFile(file).catch(() => [] as string[]),
        supabase.storage.from("moodboard").upload(path, file, { contentType: file.type, upsert: false }),
      ]);
      if (upload.error) {
        setError(`Falha ao enviar "${file.name}": ${upload.error.message}`);
        continue;
      }
      const res = await addMoodboardItem({
        project_id: project.id,
        kind: "image",
        storage_path: path,
        caption: file.name.replace(/\.[^.]+$/, ""),
        category: filter === "todas" ? "referencias" : filter,
        colors,
      });
      if (res.error) setError(res.error);
    }
    setUploading(null);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  function move(id: string, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= items.length) return;
    const next = [...items];
    [next[idx], next[j]] = [next[j], next[idx]];
    setItems(next);
    start(() => reorderMoodboard(project.id, next.map((i) => i.id)).then(() => undefined));
  }

  function dropOn(targetId: string) {
    const from = dragId.current;
    dragId.current = null;
    if (!from || from === targetId) return;
    const next = items.filter((i) => i.id !== from);
    const moved = items.find((i) => i.id === from)!;
    next.splice(
      next.findIndex((i) => i.id === targetId),
      0,
      moved,
    );
    setItems(next);
    start(() => reorderMoodboard(project.id, next.map((i) => i.id)).then(() => undefined));
  }

  function remove(id: string) {
    setItems((s) => s.filter((i) => i.id !== id));
    start(() => deleteMoodboardItem(id, project.id).then(() => router.refresh()));
  }

  function patch(id: string, p: { caption?: string; category?: MoodCategory }) {
    setItems((s) => s.map((i) => (i.id === id ? { ...i, ...p } : i)));
    start(() => updateMoodboardItem(id, project.id, p).then(() => undefined));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => fileRef.current?.click()} disabled={!!uploading}>
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
            {uploading ?? "Enviar imagens"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={(e) => onFiles(e.target.files)}
          />
          <PinterestImport projectId={project.id} category={filter === "todas" ? "referencias" : filter} onDone={() => router.refresh()} />
          <AddLinkOrNote projectId={project.id} category={filter === "todas" ? "referencias" : filter} onDone={() => router.refresh()} />
        </div>
        <div className="flex rounded-lg bg-salvia p-1">
          {(
            [
              ["organizar", "Organizar", LayoutGrid],
              ["composicao", "Composição visual", Sparkles],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold",
                view === k ? "bg-white text-petroleo-900 shadow-sm" : "text-cinza-700",
              )}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="flex items-center justify-between rounded-lg bg-perigo/10 px-3 py-2 text-sm text-perigo">
          {error}
          <button onClick={() => setError(null)} aria-label="Fechar">
            <X size={14} />
          </button>
        </p>
      ) : null}

      {view === "composicao" ? (
        <Composition project={project} items={items} signedUrls={signedUrls} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-1.5">
              {(["todas", ...Object.keys(MOOD_CATEGORIES)] as (MoodCategory | "todas")[]).map((c) => {
                const count = c === "todas" ? items.length : items.filter((i) => i.category === c).length;
                return (
                  <button
                    key={c}
                    onClick={() => setFilter(c)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold",
                      filter === c ? "bg-petroleo-900 text-creme" : "bg-white text-cinza-700 ring-1 ring-salvia-300 hover:bg-salvia",
                    )}
                  >
                    {c === "todas" ? "Todas" : MOOD_CATEGORIES[c]} {count ? `(${count})` : ""}
                  </button>
                );
              })}
            </div>

            {shown.length === 0 ? (
              <EmptyState icon={<ImagePlus size={28} />} title="Seu moodboard está vazio">
                Envie imagens do seu computador, importe uma pasta pública do Pinterest, cole links ou descreva referências
                visuais. Pastas secretas do Pinterest não podem ser importadas: para usar essas imagens, salve-as e envie pelo
                upload.
              </EmptyState>
            ) : (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {shown.map((it) => {
                  const src = it.storage_path ? signedUrls[it.storage_path] : null;
                  return (
                    <li
                      key={it.id}
                      draggable
                      onDragStart={() => (dragId.current = it.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => dropOn(it.id)}
                      className="group flex flex-col overflow-hidden rounded-xl border border-salvia-200 bg-white shadow-sm"
                    >
                      <div className="relative aspect-[4/3] bg-salvia">
                        {it.kind === "image" && src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={src} alt={it.caption ?? "Imagem do moodboard"} className="h-full w-full object-cover" />
                        ) : it.kind === "link" ? (
                          <a
                            href={it.url ?? "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-petroleo-800"
                          >
                            <Link2 size={22} />
                            <span className="line-clamp-2 break-all">{it.url}</span>
                            <span className="inline-flex items-center gap-1 font-semibold">
                              Abrir <ExternalLink size={11} />
                            </span>
                          </a>
                        ) : it.kind === "note" ? (
                          <div className="flex h-full flex-col gap-2 overflow-auto bg-ouro-50 p-3 text-xs leading-relaxed text-petroleo-900">
                            <NotebookPen size={16} className="text-ouro-500" />
                            {it.caption}
                          </div>
                        ) : (
                          <div className="grid h-full place-items-center text-xs text-cinza">Imagem indisponível</div>
                        )}
                        <div className="absolute top-2 right-2 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <IconBtn label="Mover para trás" onClick={() => move(it.id, -1)}>
                            <ArrowLeft size={13} />
                          </IconBtn>
                          <IconBtn label="Mover para frente" onClick={() => move(it.id, 1)}>
                            <ArrowRight size={13} />
                          </IconBtn>
                          <IconBtn label="Remover" onClick={() => remove(it.id)}>
                            <Trash2 size={13} />
                          </IconBtn>
                        </div>
                      </div>
                      {it.colors.length ? (
                        <div className="flex h-2">
                          {it.colors.map((c) => (
                            <span key={c} className="flex-1" style={{ background: c }} title={c} />
                          ))}
                        </div>
                      ) : null}
                      <div className="flex flex-col gap-1.5 p-2">
                        {it.kind !== "note" ? (
                          <input
                            defaultValue={it.caption ?? ""}
                            onBlur={(e) => e.target.value !== (it.caption ?? "") && patch(it.id, { caption: e.target.value })}
                            className="w-full rounded px-1 text-xs font-medium text-tinta hover:bg-salvia/60 focus:bg-white focus:outline-none focus:ring-1 focus:ring-ouro-400"
                            placeholder="Legenda"
                            aria-label="Legenda"
                          />
                        ) : null}
                        <select
                          value={it.category}
                          onChange={(e) => patch(it.id, { category: e.target.value as MoodCategory })}
                          className="w-full rounded bg-salvia/60 px-1 py-0.5 text-[11px] font-semibold text-petroleo-800"
                          aria-label="Categoria"
                        >
                          {Object.entries(MOOD_CATEGORIES).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-6">
            <PaletteEditor project={project} extracted={extracted} />
            <VisualDescriptions project={project} />
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-7 w-7 place-items-center rounded-md bg-petroleo-950/70 text-creme backdrop-blur hover:bg-petroleo-950"
    >
      {children}
    </button>
  );
}

function AddLinkOrNote({ projectId, category, onDone }: { projectId: string; category: MoodCategory; onDone: () => void }) {
  const [mode, setMode] = useState<null | "link" | "note">(null);
  const [value, setValue] = useState("");
  const [caption, setCaption] = useState("");
  const [cat, setCat] = useState<MoodCategory>(category);
  const [pending, start] = useTransition();
  const isPinterest = /pinterest\.|pin\.it/i.test(value);

  function save() {
    if (!value.trim()) return;
    start(async () => {
      await addMoodboardItem(
        mode === "link"
          ? { project_id: projectId, kind: "link", url: value.trim(), caption: caption || null, category: cat }
          : { project_id: projectId, kind: "note", caption: value.trim(), category: cat },
      );
      setMode(null);
      setValue("");
      setCaption("");
      onDone();
    });
  }

  if (!mode)
    return (
      <>
        <Button variant="secondary" onClick={() => setMode("link")}>
          <Link2 size={16} /> Adicionar link
        </Button>
        <Button variant="secondary" onClick={() => setMode("note")}>
          <NotebookPen size={16} /> Descrever referência
        </Button>
      </>
    );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-petroleo-950/50 p-4" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md">
        <CardHeader
          title={mode === "link" ? "Adicionar link" : "Descrever referência visual"}
          action={
            <Button size="icon" variant="ghost" onClick={() => setMode(null)} aria-label="Fechar">
              <X size={16} />
            </Button>
          }
        />
        <CardBody className="flex flex-col gap-4">
          {mode === "link" ? (
            <>
              <Field label="URL" htmlFor="mood-url">
                <Input id="mood-url" type="url" value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://" autoFocus />
              </Field>
              {isPinterest ? (
                <p className="rounded-lg bg-info/10 px-3 py-2 text-xs text-info">
                  O link fica salvo como referência. Para trazer as imagens de uma pasta pública, com a paleta de cores, use
                  &quot;Importar do Pinterest&quot;.
                </p>
              ) : null}
              <Field label="Legenda" htmlFor="mood-cap">
                <Input id="mood-cap" value={caption} onChange={(e) => setCaption(e.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Descrição" htmlFor="mood-note" hint="Ex.: vilarejo de pedra no alto da serra, neblina de manhã, luz de lamparina.">
              <Textarea id="mood-note" rows={5} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
            </Field>
          )}
          <Field label="Categoria" htmlFor="mood-cat">
            <Select id="mood-cat" value={cat} onChange={(e) => setCat(e.target.value as MoodCategory)}>
              {Object.entries(MOOD_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Button onClick={save} disabled={pending || !value.trim()}>
            {pending ? "Salvando…" : "Adicionar ao moodboard"}
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}

function PaletteEditor({ project, extracted }: { project: Project; extracted: string[] }) {
  const router = useRouter();
  const [palette, setPalette] = useState<string[]>(project.visual_identity?.palette ?? []);
  const [custom, setCustom] = useState("#0d414a");
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(palette) !== JSON.stringify(project.visual_identity?.palette ?? []);

  const save = () => start(() => updateVisualIdentity(project.id, { palette }).then(() => router.refresh()));
  const add = (c: string) => setPalette((p) => (p.includes(c) || p.length >= 8 ? p : [...p, c]));

  return (
    <Card>
      <CardHeader title="Paleta de cores" description="A paleta oficial do livro, usada na Identidade do Projeto." />
      <CardBody className="flex flex-col gap-4">
        {extracted.length ? (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-cinza-700">Extraída das imagens</span>
              <DataBadge kind="estimativa" />
            </div>
            <div className="flex gap-1.5">
              {extracted.map((c) => (
                <button
                  key={c}
                  onClick={() => add(c)}
                  title={`Adicionar ${c}`}
                  className="group relative h-10 flex-1 rounded-md border border-black/10"
                  style={{ background: c }}
                >
                  <Plus size={14} className="absolute inset-0 m-auto text-white opacity-0 drop-shadow group-hover:opacity-100" />
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" className="mt-2" onClick={() => setPalette(extracted)}>
              <Palette size={14} /> Usar todas
            </Button>
          </div>
        ) : (
          <p className="text-xs text-cinza">Envie imagens para a Baruque calcular as cores predominantes.</p>
        )}

        <div>
          <span className="mb-2 block text-xs font-semibold text-cinza-700">Paleta do projeto</span>
          {palette.length ? (
            <ul className="flex flex-wrap gap-2">
              {palette.map((c) => (
                <li key={c} className="flex items-center gap-1.5 rounded-full border border-salvia-200 py-1 pr-1.5 pl-1 text-xs">
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: c }} />
                  {c.toUpperCase()}
                  <button onClick={() => setPalette((p) => p.filter((x) => x !== c))} aria-label={`Remover ${c}`} className="text-cinza hover:text-perigo">
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-cinza italic">Nenhuma cor escolhida.</p>
          )}
          <div className="mt-3 flex items-center gap-2">
            <input type="color" value={custom} onChange={(e) => setCustom(e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-salvia-300" aria-label="Escolher cor" />
            <Button size="sm" variant="secondary" onClick={() => add(custom)}>
              Adicionar cor
            </Button>
          </div>
        </div>
        <Button onClick={save} disabled={!dirty || pending}>
          {pending ? "Salvando…" : "Salvar paleta"}
        </Button>
      </CardBody>
    </Card>
  );
}

const DESCRIPTION_FIELDS: { key: keyof VisualIdentity; label: string; placeholder: string }[] = [
  { key: "atmosphere", label: "Atmosfera", placeholder: "Melancólica e esperançosa, névoa, luz dourada de fim de tarde" },
  { key: "scenarios", label: "Cenários", placeholder: "Vales, vilarejos de pedra, mosteiro na montanha" },
  { key: "architecture", label: "Arquitetura", placeholder: "Pedra, madeira escura, arcos simples" },
  { key: "clothing", label: "Vestuário", placeholder: "Capas de lã, tons terrosos, couro" },
  { key: "symbols", label: "Elementos simbólicos", placeholder: "Lamparina, rolo de pergaminho, estrela" },
  { key: "art_style", label: "Estilo artístico", placeholder: "Pintura digital com textura, iluminação cinematográfica" },
  { key: "aesthetic_refs", label: "Referências estéticas", placeholder: "Filmes, ilustradores, artistas" },
];

function VisualDescriptions({ project }: { project: Project }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const vi = project.visual_identity ?? {};

  return (
    <Card>
      <CardHeader title="Organização visual" description="Descreva com suas palavras o que as imagens comunicam." />
      <CardBody>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const patch: Record<string, string | null> = {};
            for (const f of DESCRIPTION_FIELDS) patch[f.key] = (fd.get(f.key) as string)?.trim() || null;
            start(() =>
              updateVisualIdentity(project.id, patch).then(() => {
                setSaved(true);
                router.refresh();
              }),
            );
          }}
        >
          {DESCRIPTION_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} htmlFor={`vi-${f.key}`}>
              <Textarea
                id={`vi-${f.key}`}
                name={f.key}
                rows={2}
                className="min-h-16"
                defaultValue={(vi[f.key] as string) ?? ""}
                placeholder={f.placeholder}
                onChange={() => setSaved(false)}
              />
            </Field>
          ))}
          <Button type="submit" disabled={pending}>
            {pending ? "Salvando…" : saved ? "Salvo" : "Salvar descrições"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function Composition({
  project,
  items,
  signedUrls,
}: {
  project: Project;
  items: MoodboardItem[];
  signedUrls: Record<string, string>;
}) {
  const images = items.filter((i) => i.kind === "image" && i.storage_path && signedUrls[i.storage_path]);
  const notes = items.filter((i) => i.kind === "note");
  const vi = project.visual_identity ?? {};
  const palette = vi.palette?.length ? vi.palette : mergePalettes(items.flatMap((i) => i.colors), 6);
  // Padrão de mosaico: alguns blocos ocupam mais espaço para dar ritmo à composição
  const spans = ["col-span-2 row-span-2", "", "", "row-span-2", "", "col-span-2", "", ""];
  const descriptors = DESCRIPTION_FIELDS.map((f) => ({ label: f.label, value: vi[f.key] as string | undefined })).filter(
    (d) => d.value,
  );

  if (!images.length && !notes.length && !descriptors.length)
    return (
      <EmptyState icon={<Sparkles size={28} />} title="Ainda não há material para compor">
        Envie imagens ou escreva descrições visuais para gerar a composição do projeto.
      </EmptyState>
    );

  return (
    <Card className="overflow-hidden">
      <div className="bg-petroleo-900 p-6 text-creme md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-ouro-300 uppercase">Composição visual</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold">{project.title}</h2>
            {vi.atmosphere ? <p className="mt-1 max-w-xl text-sm text-creme/75">{vi.atmosphere}</p> : null}
          </div>
          {palette.length ? (
            <div className="flex overflow-hidden rounded-lg border border-white/15">
              {palette.map((c) => (
                <div key={c} className="flex h-14 w-12 items-end justify-center pb-1 text-[9px] font-semibold text-white/80" style={{ background: c }}>
                  {c.toUpperCase()}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {images.length ? (
        <div className="grid auto-rows-[140px] grid-cols-2 gap-1 bg-petroleo-950 p-1 md:grid-cols-4">
          {images.map((it, i) => (
            <figure key={it.id} className={cn("relative overflow-hidden", spans[i % spans.length])}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={signedUrls[it.storage_path!]} alt={it.caption ?? ""} className="h-full w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pt-6 pb-1.5 text-[11px] font-medium text-white">
                {MOOD_CATEGORIES[it.category]}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : null}
      {descriptors.length || notes.length ? (
        <CardBody className="grid gap-4 md:grid-cols-3">
          {descriptors.map((d) => (
            <div key={d.label}>
              <p className="text-[11px] font-bold tracking-wide text-ouro-500 uppercase">{d.label}</p>
              <p className="mt-1 text-sm text-tinta">{d.value}</p>
            </div>
          ))}
          {notes.map((n) => (
            <div key={n.id}>
              <p className="text-[11px] font-bold tracking-wide text-ouro-500 uppercase">{MOOD_CATEGORIES[n.category]}</p>
              <p className="mt-1 text-sm text-tinta italic">{n.caption}</p>
            </div>
          ))}
        </CardBody>
      ) : null}
    </Card>
  );
}
