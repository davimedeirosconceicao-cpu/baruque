import { cn } from "@/lib/utils";

export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M12 1.5c.5 5.3 2.2 8 7.5 10.5-5.3 2.5-7 5.2-7.5 10.5-.5-5.3-2.2-8-7.5-10.5C9.8 9.5 11.5 6.8 12 1.5Z"
      />
    </svg>
  );
}

/** O mago da Baruque (da identidade visual). A cor vem de currentColor. */
export function Mago({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block bg-current", className)}
      style={{
        aspectRatio: "845 / 1014",
        maskImage: "url(/mago.png)",
        WebkitMaskImage: "url(/mago.png)",
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-bold tracking-tight", className)}>
      <span
        className={cn(
          "grid h-8 w-8 place-items-center rounded-lg",
          tone === "light" ? "bg-ouro-400 text-petroleo-950" : "bg-petroleo-900 text-ouro-400",
        )}
      >
        <Mago className="h-6" />
      </span>
      <span className={cn("text-xl", tone === "light" ? "text-creme" : "text-petroleo-900")}>baruque</span>
    </span>
  );
}
