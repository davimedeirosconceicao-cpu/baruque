import { Button } from "@/components/ui/button";
import { DataBadge } from "@/components/ui/badge";
import { applyRecommendation } from "@/lib/actions/manuscript";
import type { Recommendation } from "@/lib/manuscript/progress";
import { Check, Lightbulb } from "lucide-react";

export function Recommendations({ projectId, items }: { projectId: string; items: Recommendation[] }) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-ouro-200 bg-ouro-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-ouro-500" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-petroleo-900">{r.title}</p>
                <DataBadge kind="sugestao" />
              </div>
              <p className="mt-0.5 text-sm text-cinza">{r.rationale}</p>
            </div>
          </div>
          {r.action ? (
            <form action={applyRecommendation} className="shrink-0">
              <input type="hidden" name="project_id" value={projectId} />
              <input type="hidden" name="recommendation" value={r.id} />
              <Button size="sm" variant="secondary">
                <Check size={14} /> Aplicar
              </Button>
            </form>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
