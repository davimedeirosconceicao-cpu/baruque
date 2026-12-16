"use client";

import { syncGoogleDoc, unlinkGoogleDoc, type SyncResult } from "@/lib/actions/manuscript";
import {
  cachedToken,
  exportDocx,
  getDocMeta,
  googleDocsEnabled,
  GoogleAuthError,
  pickDocument,
  requestToken,
} from "@/lib/google/client";
import { formatNumber } from "@/lib/utils";
import { CircleCheck, ExternalLink, FileText, Loader2, RefreshCw, Unlink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "../ui/button";
import { GoogleDocsNote } from "./google-docs-note";

const RETRIES = 3;
const RETRY_DELAY_MS = 4000;

export type LinkedDoc = { id: string; name: string; url: string; lastSyncedAt: string | null } | null;

function timeAgo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function GoogleDocsSync({ projectId, linked }: { projectId: string; linked: LinkedDoc }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const autoRan = useRef(false);

  async function run(docId: string, interactive: boolean, picked?: { name: string }) {
    setError(null);
    setResult(null);
    let token = cachedToken();
    try {
      if (!token) {
        if (!interactive) return;
        setBusy("Autorizando no Google…");
        token = await requestToken();
      }
      setBusy("Lendo o documento no Google Docs…");
      let meta;
      try {
        meta = await getDocMeta(token, docId);
      } catch (e) {
        if (!(e instanceof GoogleAuthError) || !interactive) throw e;
        token = await requestToken();
        meta = await getDocMeta(token, docId);
      }
      // A exportação do Drive pode demorar alguns segundos para refletir o que acabou de ser
      // escrito. Se o Drive já acusa a mudança mas o texto veio igual, tentamos de novo.
      let res: SyncResult | undefined;
      for (let attempt = 0; attempt < RETRIES; attempt++) {
        if (attempt > 0) {
          setBusy("O Google ainda está salvando, tentando de novo…");
          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        }
        const file = await exportDocx(token, docId);
        setBusy("Calculando as métricas…");
        const fd = new FormData();
        fd.set("project_id", projectId);
        fd.set("doc_id", docId);
        fd.set("doc_name", picked?.name ?? meta.name);
        fd.set("modified_time", meta.modifiedTime);
        if (attempt === RETRIES - 1) fd.set("final_attempt", "1");
        fd.set("file", file);
        res = await syncGoogleDoc(fd);
        if (!res?.stale) break;
      }
      if (res?.error) setError(res.error);
      else if (res?.unchanged)
        setResult(
          res.stale
            ? "O Google ainda não liberou a última alteração. Espere alguns segundos e sincronize de novo."
            : "Tudo em dia: o texto é o mesmo da última sincronização.",
        );
      else if (!res?.words) setResult("Documento vinculado. Ele ainda está vazio, e as métricas aparecem assim que você começar a escrever.");
      else setResult(`Versão ${res?.version} registrada com ${formatNumber(res?.words ?? 0)} palavras.`);
      router.refresh();
    } catch (e) {
      if (interactive || !(e instanceof GoogleAuthError)) setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function connect() {
    setError(null);
    try {
      setBusy("Autorizando no Google…");
      const token = cachedToken() ?? (await requestToken());
      setBusy("Escolha o documento na janela do Google…");
      const doc = await pickDocument(token);
      if (!doc) return setBusy(null);
      await run(doc.id, true, doc);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  // Ao abrir a página: sincroniza sozinho se já houver autorização do Google nesta sessão.
  useEffect(() => {
    if (!linked || autoRan.current || !cachedToken()) return;
    autoRan.current = true;
    void run(linked.id, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked?.id]);

  if (!googleDocsEnabled()) return <GoogleDocsNote />;

  const feedback = (
    <>
      {error ? (
        <p className="mt-2 text-sm text-perigo" role="alert">
          {error}
        </p>
      ) : null}
      {result ? (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-sucesso" role="status">
          <CircleCheck size={15} className="shrink-0" /> {result}
        </p>
      ) : null}
    </>
  );

  if (linked) {
    // Barra no topo do painel: a sincronização é a ação principal de quem escreve no Google Docs
    return (
      <div className="rounded-xl border border-info/25 bg-white p-4 text-sm shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info/10 text-info">
              <FileText size={18} />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold text-petroleo-900">
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sucesso/60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-sucesso" />
                </span>
                Sincronização ativa com o Google Docs
              </p>
              <a
                href={linked.url}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-semibold text-petroleo-700 hover:underline"
              >
                <span className="truncate">{linked.name}</span> <ExternalLink size={12} className="shrink-0" />
              </a>
              <p className="mt-0.5 text-xs text-cinza">
                {linked.lastSyncedAt ? `Última sincronização ${timeAgo(linked.lastSyncedAt)}. ` : ""}
                O Google Docs leva alguns segundos para salvar o que você escreve, então a última frase pode demorar um pouco para
                aparecer aqui.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1">
            <Button size="md" onClick={() => run(linked.id, true)} disabled={!!busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} {busy ?? "Sincronizar agora"}
            </Button>
            <Button size="sm" variant="ghost" onClick={connect} disabled={!!busy}>
              Trocar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!!busy}
              title="Desconectar o documento"
              onClick={async () => {
                await unlinkGoogleDoc(projectId);
                router.refresh();
              }}
            >
              <Unlink size={14} /> Desconectar
            </Button>
          </div>
        </div>
        {feedback}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-info/20 bg-info/5 p-4 text-sm">
      <div className="flex items-start gap-3">
        <FileText size={18} className="mt-0.5 shrink-0 text-info" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-petroleo-900">Escreve no Google Docs?</p>
          <p className="mt-0.5 text-cinza">
            Conecte o documento do manuscrito e a Baruque passa a ler as atualizações direto dele. Ela só tem acesso ao documento que
            você escolher. Pode ser um documento novo, ainda em branco.
          </p>
          <div className="mt-3">
            <Button size="sm" onClick={connect} disabled={!!busy}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} {busy ?? "Conectar documento do Google Docs"}
            </Button>
          </div>
          {feedback}
        </div>
      </div>
    </div>
  );
}
