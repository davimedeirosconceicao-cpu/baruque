import { HelpCircle } from "lucide-react";

export type HelpContent = { what: string; why: string; examples: string[] };

/** Ícone de ajuda que abre a explicação do campo, com exemplos. */
export function FieldHelp({ label, help }: { label: string; help: HelpContent }) {
  return (
    <details className="group open:w-full">
      <summary
        className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-semibold text-petroleo-600 hover:bg-salvia [&::-webkit-details-marker]:hidden"
        aria-label={`Ajuda: ${label}`}
      >
        <HelpCircle size={16} />
        <span className="group-open:hidden">Ajuda</span>
        <span className="hidden group-open:inline">Fechar ajuda</span>
      </summary>
      <div className="mt-2 rounded-lg border border-salvia-300 bg-creme p-3 text-sm leading-relaxed text-tinta">
        <p>
          <strong className="text-petroleo-900">O que preencher: </strong>
          {help.what}
        </p>
        <p className="mt-2">
          <strong className="text-petroleo-900">Por que importa: </strong>
          {help.why}
        </p>
        <p className="mt-2 font-semibold text-petroleo-900">Exemplos</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-cinza-700">
          {help.examples.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    </details>
  );
}
