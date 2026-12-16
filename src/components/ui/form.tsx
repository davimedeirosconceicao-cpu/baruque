import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";
import { FieldHelp, type HelpContent } from "./field-help";

const control =
  "w-full rounded-lg border border-salvia-300 bg-white px-3 text-sm text-tinta placeholder:text-cinza/70 shadow-[inset_0_1px_0_rgb(0_0_0/0.02)] focus:border-petroleo-600 focus:outline-none focus:ring-2 focus:ring-ouro-400/40 disabled:bg-salvia/60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 py-2 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(control, "h-10 pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  help,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  help?: HelpContent;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {help ? (
        <div className="flex flex-wrap items-center gap-x-2">
          <label htmlFor={htmlFor} className="text-sm font-semibold text-petroleo-900">
            {label}
          </label>
          <FieldHelp label={label} help={help} />
        </div>
      ) : (
        <label htmlFor={htmlFor} className="text-sm font-semibold text-petroleo-900">
          {label}
        </label>
      )}
      {children}
      {hint ? <p className="text-xs text-cinza">{hint}</p> : null}
    </div>
  );
}

/** Campo de texto com sugestões (datalist): aceita valores da lista ou livres. */
export function ComboInput({
  id,
  options,
  ...props
}: ComponentProps<"input"> & { id: string; options: readonly string[] }) {
  return (
    <>
      <Input id={id} list={`${id}-options`} autoComplete="off" {...props} />
      <datalist id={`${id}-options`}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
}
