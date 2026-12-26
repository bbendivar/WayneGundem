import { cn } from 'cn'
import { ExternalLink } from '@/components/shared/external-link'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { useEarthquakes } from '@/hooks/queries'
import type { Earthquake } from '@/types/api'
import type { Display } from '@/utils/display'
import { formatDateTime, formatNumber, formatRelative } from '@/utils/format'
import { toneStyle, type Tone } from '@/utils/tones'

const toneOf = (magnitude: number): Tone => (magnitude >= 5 ? 'red' : magnitude >= 4 ? 'orange' : 'slate')

const mapUrl = ({ latitude, longitude }: Earthquake) =>
  `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=9/${latitude}/${longitude}`

export function QuakeList({ items }: { items: Earthquake[] }) {
  return (
    <ul className="divide-y">
      {items.map((quake) => (
        <li key={quake.id} className="group relative flex items-center gap-3 py-2 text-sm">
          <span
            style={toneStyle(toneOf(quake.magnitude))}
            className={cn(
              'tone-soft flex h-9 w-12 shrink-0 items-center justify-center rounded-xl font-bold tabular-nums',
              quake.magnitude >= 4 && 'text-base',
            )}
          >
            <span className="sr-only">Büyüklük </span>
            {formatNumber(quake.magnitude, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="leading-snug font-medium break-words group-hover:text-primary">
              <ExternalLink href={mapUrl(quake)} title="Haritada aç" className="after:absolute after:inset-0 after:content-['']">
                {quake.place}
              </ExternalLink>
            </h3>
            <p className="text-xs text-muted-foreground">
              <time dateTime={quake.occurred_at} title={formatDateTime(quake.occurred_at)}>
                {formatRelative(quake.occurred_at)}
              </time>
              {' · '}derinlik {formatNumber(quake.depth_km, 1)} km
            </p>
          </div>
        </li>
      ))}
    </ul>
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
              <div className="list-columns">
                <QuakeList items={items.slice(0, display.count)} />
              </div>
            )}
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}
