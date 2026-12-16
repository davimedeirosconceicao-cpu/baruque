import { formatNumber, formatPercent } from "@/lib/utils";

/** Barras horizontais com o tamanho de cada capítulo; a lista também serve de tabela. */
export function ChapterBars({ chapters, goal }: { chapters: { title: string; words: number }[]; goal: number | null }) {
  const max = Math.max(goal ?? 0, ...chapters.map((c) => c.words), 1);
  const total = chapters.reduce((s, c) => s + c.words, 0);
  const avg = Math.round(total / chapters.length);
  const longest = chapters.reduce((m, c) => (c.words > m.words ? c : m), chapters[0]);
  const shortest = chapters.reduce((m, c) => (c.words < m.words ? c : m), chapters[0]);
  return (
    <div>
      <dl className="grid grid-cols-1 gap-2 border-b sm:grid-cols-3 sm:gap-3 border-salvia px-5 py-3 text-xs">
        <div>
          <dt className="text-cinza">Média por capítulo</dt>
          <dd className="mt-0.5 text-base font-semibold text-petroleo-900 tabular-nums">{formatNumber(avg)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-cinza">Mais longo</dt>
          <dd className="mt-0.5 truncate font-semibold text-petroleo-900" title={longest.title}>
            {longest.title} <span className="font-normal text-cinza tabular-nums">· {formatNumber(longest.words)}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-cinza">Mais curto</dt>
          <dd className="mt-0.5 truncate font-semibold text-petroleo-900" title={shortest.title}>
            {shortest.title} <span className="font-normal text-cinza tabular-nums">· {formatNumber(shortest.words)}</span>
          </dd>
        </div>
      </dl>
      <ol className="flex flex-col py-2" aria-label="Palavras por capítulo">
        {chapters.map((c, i) => (
          <li
            key={i}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-5 py-1.5 sm:grid-cols-[minmax(0,11rem)_1fr_auto] text-sm hover:bg-salvia/40"
            title={`${c.title}: ${formatNumber(c.words)} palavras${goal ? ` (${formatPercent(c.words / goal)} da meta por capítulo)` : ""}`}
          >
            <span className="col-span-2 truncate text-petroleo-900 sm:col-span-1">{c.title}</span>
            <span className="relative h-3">
              <span
                className="absolute inset-y-0 left-0 rounded-r bg-petroleo-700"
                style={{ width: `${Math.max(0.5, (c.words / max) * 100)}%` }}
              />
              {goal ? (
                <span className="absolute -inset-y-1 w-0.5 rounded bg-ouro-500" style={{ left: `${(goal / max) * 100}%` }} aria-hidden />
              ) : null}
            </span>
            <span className="whitespace-nowrap text-right tabular-nums text-petroleo-900">
              {formatNumber(c.words)}
              {goal ? <span className="block text-xs text-cinza">{formatPercent(c.words / goal)} da meta</span> : null}
            </span>
          </li>
        ))}
      </ol>
      {goal ? (
        <p className="border-t border-salvia px-5 py-2 text-xs text-cinza">
          A linha dourada marca a meta de {formatNumber(goal)} palavras por capítulo.
        </p>
      ) : null}
    </div>
  );
}

export function TopWords({ words, hasText }: { words: { word: string; count: number }[] | null; hasText: boolean }) {
  if (!hasText) return <p className="text-sm text-cinza">O ranking aparece quando o manuscrito tiver texto.</p>;
  if (!words) return <p className="text-sm text-cinza">Sincronize ou envie uma nova versão para ver as palavras que você mais usa.</p>;
  if (!words.length) return <p className="text-sm text-cinza">Ainda não há palavras repetidas suficientes para um ranking.</p>;
  const list = words.slice(0, 15);
  const max = list[0].count;
  return (
    <ol className="flex flex-col gap-1.5" aria-label="Palavras mais usadas">
      {list.map((w, i) => (
        <li key={w.word} className="grid grid-cols-[1.25rem_minmax(0,7rem)_1fr_auto] items-center gap-2 text-sm" title={`${w.word}: ${formatNumber(w.count)} vezes`}>
          <span className="text-right text-xs text-cinza tabular-nums">{i + 1}</span>
          <span className="truncate font-medium text-petroleo-900">{w.word}</span>
          <span className="relative h-2.5">
            <span className="absolute inset-y-0 left-0 rounded-r bg-petroleo-600/80" style={{ width: `${(w.count / max) * 100}%` }} />
          </span>
          <span className="text-right text-xs text-cinza tabular-nums">{formatNumber(w.count)}</span>
        </li>
      ))}
    </ol>
  );
}
