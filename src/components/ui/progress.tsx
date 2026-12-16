import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  marker,
  className,
  tone = "petroleo",
  label,
}: {
  value: number;
  marker?: number;
  className?: string;
  tone?: "petroleo" | "ouro" | "perigo";
  label?: string;
}) {
  const v = Math.max(0, Math.min(1, value || 0));
  const fill = { petroleo: "bg-petroleo-700", ouro: "bg-ouro-400", perigo: "bg-perigo" }[tone];
  return (
    <div
      className={cn("relative h-2 w-full overflow-visible rounded-full bg-salvia", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div className={cn("h-full rounded-full transition-[width]", fill)} style={{ width: `${v * 100}%` }} />
      {marker != null ? (
        <div
          className="absolute -top-1 h-4 w-0.5 rounded bg-ouro-500"
          style={{ left: `calc(${Math.max(0, Math.min(1, marker)) * 100}% - 1px)` }}
          title="Onde o planejamento esperava estar hoje"
        />
      ) : null}
    </div>
  );
}
