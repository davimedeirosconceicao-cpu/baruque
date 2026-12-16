import { UploadForm } from "@/components/manuscript/upload-form";
import { buttonClass } from "@/components/ui/button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { getManuscriptData } from "@/lib/data/manuscript";
import { formatNumber } from "@/lib/utils";
import { Download, FileText } from "lucide-react";

export const metadata = { title: "Versões do manuscrito" };

const dt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export default async function VersionsPage({ params }: PageProps<"/projetos/[id]/manuscrito/versoes">) {
  const { id } = await params;
  const { versions } = await getManuscriptData(id);
  if (!versions.length) {
    return (
      <EmptyState icon={<FileText size={28} />} title="Nenhuma versão enviada ainda">
        <div className="mt-4 text-left">
          <UploadForm projectId={id} />
        </div>
      </EmptyState>
    );
  }
  const list = [...versions].reverse();
  return (
    <Card>
      <CardHeader title="Histórico de versões" description="Cada envio fica guardado. A diferença mostra quanto o texto cresceu ou diminuiu." />
      <CardBody className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-salvia text-left text-xs text-cinza">
              <th className="px-5 py-2 font-semibold">Versão</th>
              <th className="px-5 py-2 font-semibold">Enviada em</th>
              <th className="px-5 py-2 text-right font-semibold">Palavras</th>
              <th className="px-5 py-2 text-right font-semibold">Diferença</th>
              <th className="px-5 py-2 text-right font-semibold">Capítulos</th>
              <th className="px-5 py-2" />
            </tr>
          </thead>
          <tbody>
            {list.map((v, i) => {
              const prev = list[i + 1];
              const delta = prev ? v.word_count - prev.word_count : null;
              return (
                <tr key={v.id} className="border-b border-salvia/70 align-top last:border-0">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-petroleo-900">v{v.version_number}</p>
                    <p className="max-w-56 truncate text-xs text-cinza" title={v.file_name ?? undefined}>
                      {v.file_name}
                    </p>
                    {v.notes ? <p className="mt-1 text-xs text-petroleo-800">{v.notes}</p> : null}
                  </td>
                  <td className="px-5 py-3 text-cinza">{dt.format(new Date(v.created_at))}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{formatNumber(v.word_count)}</td>
                  <td className={`px-5 py-3 text-right tabular-nums ${delta == null ? "text-cinza" : delta >= 0 ? "text-sucesso" : "text-perigo"}`}>
                    {delta == null ? "primeira" : `${delta >= 0 ? "+" : ""}${formatNumber(delta)}`}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{v.chapter_count ?? "—"}</td>
                  <td className="px-5 py-3 text-right">
                    {v.storage_path ? (
                      <a href={`/projetos/${id}/manuscrito/versoes/${v.id}/baixar`} className={buttonClass("ghost", "sm")}>
                        <Download size={14} /> Baixar
                      </a>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}
