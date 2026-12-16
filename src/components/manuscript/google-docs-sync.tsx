"use client";

import { syncGoogleDoc, unlinkGoogleDoc } from "@/lib/actions/manuscript";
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
      const file = await exportDocx(token, docId);
      setBusy("Calculando as métricas…");
      const fd = new FormData();
      fd.set("project_id", projectId);
      fd.set("doc_id", docId);
      fd.set("doc_name", picked?.name ?? meta.name);
      fd.set("modified_time", meta.modifiedTime);
      fd.set("file", file);
      const res = await syncGoogleDoc(fd);
      if (res?.error) setError(res.error);
      else if (res?.unchanged) setResult("Sem alterações desde a última sincronização.");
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

  return (
    <div className="rounded-xl border border-info/20 bg-info/5 p-4 text-sm">
      <div className="flex items-start gap-3">
        <FileText size={18} className="mt-0.5 shrink-0 text-info" />
        <div className="min-w-0 flex-1">
          {linked ? (
            <>
              <p className="font-semibold text-petroleo-900">Sincronizado com o Google Docs</p>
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
                Cada alteração no documento vira uma nova versão aqui.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold text-petroleo-900">Escreve no Google Docs?</p>
              <p className="mt-0.5 text-cinza">
                Conecte o documento do manuscrito e a Baruque passa a ler as atualizações direto dele. Ela só tem acesso ao
                documento que você escolher.
              </p>
            </>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {linked ? (
              <>
                <Button size="sm" onClick={() => run(linked.id, true)} disabled={!!busy}>
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} {busy ?? "Sincronizar agora"}
                </Button>
                <Button size="sm" variant="ghost" onClick={connect} disabled={!!busy}>
                  Trocar documento
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!!busy}
                  onClick={async () => {
                    await unlinkGoogleDoc(projectId);
                    router.refresh();
                  }}
                >
                  <Unlink size={14} /> Desconectar
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={connect} disabled={!!busy}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} {busy ?? "Conectar documento do Google Docs"}
              </Button>
            )}
          </div>
          {error ? (
            <p className="mt-2 text-sm text-perigo" role="alert">
              {error}
            </p>
          ) : null}
          {result ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-sucesso" role="status">
              <CircleCheck size={15} /> {result}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
