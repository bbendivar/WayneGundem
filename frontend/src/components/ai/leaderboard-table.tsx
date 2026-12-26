import type { Leaderboard } from '@/types/api'
import { formatCompact, formatDay } from '@/utils/format'

// Arena kurum adlarını küçük harfli kodlarla verir.
const ORGANIZATION_NAMES: Record<string, string> = {
  anthropic: 'Anthropic',
  google: 'Google',
  meta: 'Meta',
  openai: 'OpenAI',
  xiaomi: 'Xiaomi',
}

/**
 * Puanlar sıfırdan başlamayan bir ölçektedir; çubuk farkları abartacağı için
 * her puan güven aralığıyla birlikte nokta olarak çizilir.
 */
export function LeaderboardTable({ board, limit }: { board: Leaderboard; limit?: number }) {
  const entries = board.entries.slice(0, limit)
  const low = Math.min(...entries.map((entry) => entry.rating - entry.margin))
  const high = Math.max(...entries.map((entry) => entry.rating + entry.margin))
  const position = (value: number) => ((value - low) / Math.max(high - low, 1)) * 100

  return (
    <div>
      <table className="w-full text-sm">
        <caption className="sr-only">{board.label} modelleri, Arena puanına göre</caption>
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b text-left">
            <th scope="col" className="w-10 pb-2 font-medium">
              <span className="sr-only">Sıra</span>
            </th>
            <th scope="col" className="pb-2 font-medium">
              Model
            </th>
            <th scope="col" className="hidden w-[38%] px-3 pb-2 font-medium sm:table-cell">
              <span className="flex justify-between tabular-nums">
                <span>{low}</span>
                <span>{high}</span>
              </span>
            </th>
            <th scope="col" className="pb-2 text-right font-medium">
              Puan
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const details = [
              `${entry.rating} ± ${entry.margin} puan`,
              entry.votes !== null && `${formatCompact(entry.votes)} oy`,
            ]
              .filter(Boolean)
              .join(', ')
            return (
              <tr key={entry.model} title={details} className="border-b last:border-0 hover:bg-accent">
                <td className="py-2 pl-1 text-lg font-bold text-primary tabular-nums">{entry.rank}</td>
                <th scope="row" className="py-2 text-left font-semibold break-words">
                  {entry.model}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {entry.organization && (ORGANIZATION_NAMES[entry.organization] ?? entry.organization)}
                    {entry.organization && entry.open_license && ' · '}
                    {entry.open_license && 'açık lisans'}
                  </span>
                </th>
                <td className="hidden px-3 sm:table-cell">
                  <div aria-hidden="true" className="relative h-4">
                    <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                    <div
                      className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-primary/60"
                      style={{
                        left: `${position(entry.rating - entry.margin)}%`,
                        right: `${100 - position(entry.rating + entry.margin)}%`,
                      }}
                    />
                    <div
                      className="absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-primary"
                      style={{ left: `${position(entry.rating)}%` }}
                    />
                  </div>
                </td>
                <td className="py-2 text-right tabular-nums">
                  <span className="font-semibold">{entry.rating}</span>
                  <span className="block text-xs text-muted-foreground">±{entry.margin}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">
        Kullanıcıların kör karşılaştırma oylarına dayanır, {formatDay(board.published)} tarihli.
        Aralıkları çakışan modeller arasındaki fark kesin değildir. Veri: Arena, CC BY 4.0.
      </p>
    </div>
  )
}
