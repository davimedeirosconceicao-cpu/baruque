import { Info } from "lucide-react";

/** A integração direta com o Google Docs ainda não existe: dizemos isso e mostramos o caminho que funciona. */
export function GoogleDocsNote() {
  return (
    <div className="flex gap-3 rounded-xl border border-info/20 bg-info/5 p-4 text-sm">
      <Info size={18} className="mt-0.5 shrink-0 text-info" />
      <div>
        <p className="font-semibold text-petroleo-900">Escreve no Google Docs?</p>
        <p className="mt-0.5 text-cinza">
          A sincronização automática com o Google Docs ainda não está disponível. Por enquanto, no Docs use{" "}
          <strong className="text-petroleo-900">Arquivo › Fazer download › Microsoft Word (.docx)</strong> e envie o arquivo aqui. Cada envio vira uma
          versão, e as métricas são calculadas na hora.
        </p>
      </div>
    </div>
  );
}
