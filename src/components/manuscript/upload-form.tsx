"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { uploadManuscript, type UploadResult } from "@/lib/actions/manuscript";
import { formatNumber } from "@/lib/utils";
import { CircleCheck, FileUp, Loader2 } from "lucide-react";
import { useActionState, useRef } from "react";

export function UploadForm({ projectId, compact }: { projectId: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<UploadResult, FormData>(uploadManuscript, undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <input type="hidden" name="project_id" value={projectId} />
      <label
        htmlFor="manuscript-file"
        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-salvia-300 bg-salvia/40 px-4 py-6 text-center transition-colors hover:border-petroleo-600"
      >
        <FileUp size={compact ? 20 : 26} className="text-petroleo-700" />
        <span className="text-sm font-semibold text-petroleo-900">Escolha o arquivo do manuscrito</span>
        <span className="text-xs text-cinza">.docx (Word ou baixado do Google Docs), .txt ou .md, até 25 MB</span>
        <input
          id="manuscript-file"
          name="file"
          type="file"
          required
          accept=".docx,.txt,.md,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
          className="mt-1 max-w-full text-xs text-cinza file:mr-3 file:rounded-md file:border-0 file:bg-petroleo-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-creme"
        />
      </label>
      <Input name="notes" placeholder="Nota desta versão (opcional), ex.: terminei o capítulo 4" maxLength={200} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="gold" disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
          {pending ? "Lendo o manuscrito…" : "Enviar nova versão"}
        </Button>
        {state?.error ? <p className="text-sm text-perigo" role="alert">{state.error}</p> : null}
        {state?.ok ? (
          <p className="flex items-center gap-1.5 text-sm text-sucesso" role="status">
            <CircleCheck size={16} /> Versão {state.version} registrada com {formatNumber(state.words)} palavras.
          </p>
        ) : null}
      </div>
    </form>
  );
}
