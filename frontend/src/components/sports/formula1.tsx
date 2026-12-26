import { CalendarButton } from '@/components/shared/calendar-button'
import { ExternalLink } from '@/components/shared/external-link'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { useFormula1 } from '@/hooks/queries'
import type { Formula1, Race } from '@/types/api'
import { formatClock, formatDay, formatNumber, formatShortDay, toIstanbulDay } from '@/utils/format'
import { raceEntry } from '@/utils/ics'

const points = (value: number) => formatNumber(value, Number.isInteger(value) ? 0 : 1)

/** Sıradaki yarış bu sezonda ya da yayımlanmışsa gelecek sezondadır. */
function nextRace({ season, races, next_season }: Formula1, today = toIstanbulDay(new Date())) {
  const find = (list: Race[]) => list.find((race) => race.date >= today)
  const current = find(races)
  if (current) return { race: current, season }
  const next = next_season && find(next_season.races)
  return next ? { race: next, season: next_season.season } : null
}

export function NextRace({ data }: { data: Formula1 }) {
  const next = nextRace(data)
  if (!next) {
    return (
      <p className="text-sm">
        {data.next_season ? (
          <>
            <strong>{data.season} sezonu bitti.</strong> {data.next_season.season} yarış takvimi kaynakta henüz
            yayımlanmadı; yayımlanınca burada görünür.
          </>
        ) : (
          'Sıradaki yarış bilgisi şu anda alınamıyor.'
        )}
      </p>
    )
  }
  const { race, season } = next
  const sessions = [
    { label: 'Sprint', at: race.sprint_at },
    { label: 'Sıralama turları', at: race.qualifying_at },
    { label: 'Yarış', at: race.starts_at },
  ].filter(({ at }) => at !== null)
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-muted-foreground">Sıradaki yarış</p>
        <p className="text-lg leading-tight font-bold">{race.name}</p>
        <p className="text-sm text-muted-foreground">
          {race.circuit}, {race.city} · {formatDay(race.date)}
        </p>
        <ul className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {sessions.map(({ label, at }) => (
            <li key={label}>
              {label}: <strong className="tabular-nums">{formatClock(at!)}</strong>
            </li>
          ))}
        </ul>
      </div>
      <CalendarButton entry={raceEntry(race, season)} />
    </div>
  )
}

type Row = { position: number; name: string; detail: string | null; value: string }

export function Ranking({ label, rows }: { label: string; rows: Row[] }) {
  return (
    <ol aria-label={label} className="divide-y text-sm">
      {rows.map(({ position, name, detail, value }) => (
        <li key={position} className="flex items-baseline gap-2 py-1.5">
          <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">{position}</span>
          <span className="min-w-0 flex-1">
            <span className="font-medium">{name}</span>
            {detail && <span className="text-xs text-muted-foreground"> {detail}</span>}
          </span>
          <span className="shrink-0 font-semibold tabular-nums">{value}</span>
        </li>
      ))}
    </ol>
  )
}

export const driverRows = ({ drivers }: Formula1): Row[] =>
  drivers.map(({ position, driver, team, points: total }) => ({
    position,
    name: driver,
    detail: team,
    value: points(total),
  }))
export const teamRows = ({ teams }: Formula1): Row[] =>
  teams.map(({ position, team, points: total }) => ({ position, name: team, detail: null, value: points(total) }))
export const resultRows = ({ last_race }: Formula1): Row[] =>
  (last_race?.results ?? []).map(({ position, driver, team, outcome }) => ({
    position,
    name: driver,
    detail: team,
    value: outcome,
  }))

export function RaceList({ races, season }: { races: Race[]; season: number }) {
  const today = toIstanbulDay(new Date())
  return (
    <ul className="divide-y">
      {races.map((race) => (
        <li key={race.round} className="flex items-center gap-3 py-2 text-sm">
          <time dateTime={race.date} className="w-16 shrink-0 font-semibold tabular-nums">
            {formatShortDay(race.date)}
          </time>
          <div className="min-w-0 flex-1">
            <ExternalLink href={race.url ?? undefined} className="font-medium underline-offset-2 hover:underline">
              {race.name}
            </ExternalLink>
            <p className="text-xs text-muted-foreground">
              {race.city}, {race.country}
              {race.starts_at && race.date >= today && ` · ${formatClock(race.starts_at)}`}
            </p>
          </div>
          {race.date >= today && <CalendarButton entry={raceEntry(race, season)} />}
        </li>
      ))}
    </ul>
  )
}

const TOP = 5

export function Formula1Widget() {
  return (
    <QueryState query={useFormula1()}>
      {({ data, sources }) => (
        <>
          <NextRace data={data} />
          {data.drivers.length === 0 ? (
            <EmptyState sources={sources}>Puan durumu yok.</EmptyState>
          ) : (
            <>
              <h3 className="mt-3 text-xs font-semibold text-muted-foreground">
                {data.season} pilotlar sıralaması
              </h3>
              <Ranking label="Pilotlar sıralaması" rows={driverRows(data).slice(0, TOP)} />
            </>
          )}
          <SourceFooter sources={sources} />
        </>
      )}
    </QueryState>
  )
}
