import { formatDay, formatShortDay, formatWeekday, toIstanbulDay } from '@/utils/format'
import { byDay, type Fixture } from '@/utils/sports'
import { MatchList } from './match-list'

const DAY_MS = 24 * 60 * 60_000

function dayTitle(day: string, now = new Date()) {
  if (day === toIstanbulDay(now)) return `Bugün, ${formatShortDay(day)}`
  if (day === toIstanbulDay(new Date(now.getTime() + DAY_MS))) return `Yarın, ${formatShortDay(day)}`
  const text = day.slice(0, 4) === toIstanbulDay(now).slice(0, 4) ? formatShortDay(day) : formatDay(day)
  return `${text} ${formatWeekday(day)}`
}

type FixtureListProps = { matches: Fixture[]; withBadges?: boolean; withChannels?: boolean }

/** Gün gün maç programı; geniş alanda sütunlara bölünür. */
export function FixtureList({ matches, withBadges, withChannels }: FixtureListProps) {
  return (
    <div className="gap-8 @2xl:columns-2 @4xl:columns-3">
      {byDay(matches).map(({ day, items }) => (
        <section key={day} aria-label={dayTitle(day)} className="mb-4">
          <h3 className="break-after-avoid border-b pb-1.5 text-sm font-bold">{dayTitle(day)}</h3>
          <MatchList matches={items} withLeague timeOnly withBadges={withBadges} withChannels={withChannels} />
        </section>
      ))}
    </div>
  )
}
