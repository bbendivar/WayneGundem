import { cn } from 'cn'
import { ExternalLink } from '@/components/shared/external-link'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { useEarthquakes } from '@/hooks/queries'
import type { Earthquake } from '@/types/api'
import type { Display } from '@/utils/display'
import { formatDateTime, formatDayName, formatNumber, formatTime, toIstanbulDay } from '@/utils/format'
import { toneStyle, type Tone } from '@/utils/tones'

const toneOf = (magnitude: number): Tone => (magnitude >= 5 ? 'red' : magnitude >= 4 ? 'orange' : 'slate')

const mapUrl = ({ latitude, longitude }: Earthquake) =>
  `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=9/${latitude}/${longitude}`

/** AFAD deniz ve sınır ötesi depremlerde "Ege Denizi - [58.05 km] Datça (Muğla)" yazar. */
export function splitPlace(place: string) {
  const match = /^(.+?) - \[([\d.]+) km\] (.+)$/.exec(place)
  return match
    ? { name: match[1], near: `en yakın yer ${match[3]}, ${formatNumber(Number(match[2]), 0)} km` }
    : { name: place, near: null }
}

const byDay = (items: Earthquake[]) => {
  const days = new Map<string, Earthquake[]>()
  for (const quake of items) {
    const day = toIstanbulDay(new Date(quake.occurred_at))
    days.set(day, [...(days.get(day) ?? []), quake])
  }
  return [...days]
}

function QuakeRow({ quake }: { quake: Earthquake }) {
  const { name, near } = splitPlace(quake.place)
  const strong = quake.magnitude >= 4
  return (
    <li className="group relative flex gap-3 pb-4 last:pb-0">
      <time
        dateTime={quake.occurred_at}
        title={formatDateTime(quake.occurred_at)}
        className="w-10 shrink-0 pt-2 text-right text-xs text-muted-foreground tabular-nums"
      >
        {formatTime(quake.occurred_at)}
      </time>
      <div className="relative flex w-11 shrink-0 justify-center">
        {/* Zaman çizgisi; son satırda aşağı uzanmaz. */}
        <span aria-hidden="true" className="absolute top-0 -bottom-4 w-0.5 bg-border group-last:hidden" />
        <span className={cn('relative h-fit rounded-full bg-card-solid', strong ? 'size-11' : 'mt-0.5 size-8')}>
          <span
            style={toneStyle(toneOf(quake.magnitude))}
            className={cn(
              'tone-soft flex size-full items-center justify-center rounded-full font-bold tabular-nums',
              strong ? 'text-base' : 'text-xs',
            )}
          >
            <span className="sr-only">Büyüklük </span>
            {formatNumber(quake.magnitude, 1)}
          </span>
        </span>
      </div>
      <div className="min-w-0 flex-1 pt-1.5">
        <h4 className={cn('leading-snug break-words group-hover:text-primary', strong ? 'font-bold' : 'text-sm font-medium')}>
          <ExternalLink href={mapUrl(quake)} title="Haritada aç" className="after:absolute after:inset-0 after:content-['']">
            {name}
          </ExternalLink>
        </h4>
        <p className="text-xs text-muted-foreground">
          {near && `${near} · `}derinlik {formatNumber(quake.depth_km, 0)} km
        </p>
      </div>
    </li>
  )
}

/** Depremler gün gün, yeniden eskiye bir zaman çizgisinde. */
export function QuakeTimeline({ items }: { items: Earthquake[] }) {
  return (
    <div className="space-y-5">
      {byDay(items).map(([day, quakes]) => (
        <section key={day} aria-label={formatDayName(day)}>
          <h3 className="mb-3 flex items-baseline gap-2 text-sm font-bold">
            {formatDayName(day)}
            <span className="text-xs font-normal text-muted-foreground">{quakes.length} deprem</span>
          </h3>
          <ol>
            {quakes.map((quake) => (
              <QuakeRow key={quake.id} quake={quake} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}

export function QuakesWidget({ display }: { display: Display }) {
  return (
    <QueryState query={useEarthquakes()}>
      {({ data, sources }) => {
        const items = data.items.filter(({ magnitude }) => magnitude >= display.magnitude)
        return (
          <>
            {items.length === 0 ? (
              <EmptyState sources={sources}>
                Son üç günde {formatNumber(display.magnitude, 1)} ve üzeri deprem yok.
              </EmptyState>
            ) : (
              <QuakeTimeline items={items.slice(0, display.count)} />
            )}
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}
