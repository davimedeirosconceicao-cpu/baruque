import { cn } from "@/lib/utils";
import { Calculator, CircleCheck, Sparkles, Wand2 } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  neutral: "bg-salvia text-petroleo-800",
  gold: "bg-ouro-100 text-ouro-700",
  success: "bg-sucesso/10 text-sucesso",
  warning: "bg-alerta/10 text-alerta",
  danger: "bg-perigo/10 text-perigo",
  info: "bg-info/10 text-info",
  dark: "bg-petroleo-900 text-creme",
} as const;

export type Tone = keyof typeof tones;

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/**
 * Selo que diferencia a natureza de um número ou texto na interface:
 * dado real (vem do manuscrito ou do que o autor registrou), estimativa
 * (cálculo da Baruque), sugestão por regras ou sugestão da IA.
 */
export function DataBadge({ kind }: { kind: "real" | "estimativa" | "sugestao" | "ia" }) {
  const map = {
    real: { tone: "success" as Tone, icon: <CircleCheck size={12} />, label: "Dado real" },
    estimativa: { tone: "info" as Tone, icon: <Calculator size={12} />, label: "Estimativa" },
    sugestao: { tone: "gold" as Tone, icon: <Wand2 size={12} />, label: "Sugestão da Baruque" },
    ia: { tone: "gold" as Tone, icon: <Sparkles size={12} />, label: "Sugestão da IA" },
  }[kind];
  return (
    <Badge tone={map.tone} className="text-[11px]">
      {map.icon}
      {map.label}
    </Badge>
  );
}
