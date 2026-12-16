import { Construction } from "lucide-react";
import { EmptyState } from "../ui/card";
import { PageContainer, PageHeader } from "./page-header";

export function ComingSoon({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <PageContainer>
      <PageHeader eyebrow={eyebrow} title={title} />
      <div className="mt-8">
        <EmptyState icon={<Construction size={28} />} title="Este módulo ainda está em desenvolvimento">
          {children}
        </EmptyState>
      </div>
    </PageContainer>
  );
}
