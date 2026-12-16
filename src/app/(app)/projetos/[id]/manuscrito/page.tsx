import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata = { title: "Manuscrito" };

export default function ManuscriptPage() {
  return (
    <ComingSoon eyebrow="Módulo 03" title="Manuscrito">
      Envio de arquivos .docx, extração de métricas e metas de escrita chegam em uma próxima entrega.
    </ComingSoon>
  );
}
