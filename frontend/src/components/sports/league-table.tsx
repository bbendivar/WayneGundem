import { cn } from 'cn'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { RemoteImage } from '@/components/shared/remote-image'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { useSports } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { League } from '@/types/api'
import { isSameClub } from '@/utils/teams'

/** Kaynağın puan durumunu verdiği ligler. */
export const TABLE_LEAGUES = [
  { id: '4339', name: 'Süper Lig' },
  { id: '4328', name: 'Premier League' },
  { id: '4335', name: 'La Liga' },
]

/** Dar kutuda takım adına yer kalsın diye gizlenir. */
const WIDE_ONLY = 'hidden @sm:table-cell'
const COLUMNS = [
  { short: 'O', long: 'Oynadığı', className: 'w-7' },
  { short: 'G', long: 'Galibiyet', className: cn('w-7', WIDE_ONLY) },
  { short: 'B', long: 'Beraberlik', className: cn('w-7', WIDE_ONLY) },
  { short: 'M', long: 'Mağlubiyet', className: cn('w-7', WIDE_ONLY) },
  { short: 'AV', long: 'Averaj', className: 'w-11' },
  { short: 'P', long: 'Puan', className: 'w-9' },
]

export function LeagueTable({ league }: { league: League }) {
  const { team } = useSettings().settings
  if (!league.table) return null
  const { rows, is_complete } = league.table
  return (
    <div className="@container">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{league.name} puan durumu</caption>
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th scope="col" className="w-6 py-1.5 text-left font-semibold">
              <span className="sr-only">Sıra</span>
            </th>
            <th scope="col" className="text-left font-semibold">
              Takım
            </th>
            {COLUMNS.map(({ short, long, className }) => (
              <th key={short} scope="col" title={long} className={cn('text-right font-semibold', className)}>
                <span aria-hidden="true">{short}</span>
                <span className="sr-only">{long}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => {
            const difference = row.goals_for - row.goals_against
            const isOwn = team !== null && isSameClub(row.team.name, team)
            return (
              <tr key={row.team.name} className={cn(isOwn && 'bg-accent font-semibold')}>
                <td className="py-1.5 text-muted-foreground">{row.rank}</td>
                <th scope="row" className="max-w-0 pr-1 text-left font-medium">
                  <span className="flex items-center gap-2">
                    {row.team.badge_url && (
                      <RemoteImage src={row.team.badge_url} className="size-5 shrink-0 rounded-none bg-transparent object-contain" />
                    )}
                    <span className="truncate">{row.team.name}</span>
                  </span>
                </th>
                <td className="text-right">{row.played}</td>
                <td className={cn('text-right', WIDE_ONLY)}>{row.won}</td>
                <td className={cn('text-right', WIDE_ONLY)}>{row.drawn}</td>
                <td className={cn('text-right', WIDE_ONLY)}>{row.lost}</td>
                <td className="text-right">{difference > 0 ? `+${difference}` : difference}</td>
                <td className="text-right font-bold">{row.points}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">
        {is_complete
          ? 'Tamamlanan maçlardan hesaplanır. Puan eşitliğinde genel averaja bakılır; ligin kendi sıralaması ikili averaj yüzünden farklı olabilir.'
          : 'Şimdilik yalnızca ilk beş sıra var. Tablonun tamamı maç sonuçları yüklendikçe hesaplanır.'}
      </p>
    </div>
  )
}

/** Ana sayfadaki puan durumu; ligi bölümün ayarından seçilir. */
export function TableWidget({ leagueId }: { leagueId: string }) {
  return (
    <QueryState query={useSports()} skeleton={<ListSkeleton rows={6} />}>
      {({ data, sources }) => {
        const league = data.leagues.find(({ id }) => id === leagueId)
        return (
          <>
            {league?.table ? (
              <>
                <h3 className="mb-1 text-sm font-semibold">{league.name}</h3>
                <LeagueTable league={league} />
              </>
            ) : (
              <EmptyState sources={sources}>
                Puan durumu henüz hazır değil; uygulama açıldıktan sonra birkaç dakika sürebilir.
              </EmptyState>
            )}
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}

export function TableLeague({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <label className="block text-sm font-semibold [&>div]:mt-2 [&>div]:w-full">
      Lig
      <NativeSelect className="font-normal" value={value} onChange={(event) => onChange(event.target.value)}>
        {TABLE_LEAGUES.map(({ id, name }) => (
          <NativeSelectOption key={id} value={id}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  )
}
