import { CalendarButton } from '@/components/shared/calendar-button'
import { ExternalLink } from '@/components/shared/external-link'
import type { Happening } from '@/types/api'
import { formatShortDay } from '@/utils/format'

function placeText({ online, city, venue }: Happening) {
  const place = [venue, city].filter(Boolean).join(', ')
  if (online) return place ? `${place} ve çevrim içi` : 'Çevrim içi'
  return place || 'Yer bilgisi yok'
}

export function HappeningList({ items }: { items: Happening[] }) {
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.id} className="group relative flex gap-3 py-2.5 text-sm">
          <div className="w-20 shrink-0">
            <time dateTime={item.starts_on} className="block font-semibold tabular-nums">
              {formatShortDay(item.starts_on)}
            </time>
            {item.ends_on !== item.starts_on && (
              <span className="text-xs text-muted-foreground">– {formatShortDay(item.ends_on)}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="leading-snug font-semibold break-words group-hover:text-primary">
              <ExternalLink href={item.url} className="after:absolute after:inset-0 after:content-['']">
                {item.title}
              </ExternalLink>
            </h3>
            <p className="text-xs text-muted-foreground">
              {item.kind === 'technology' ? 'Teknoloji' : 'Kültür sanat'} · {placeText(item)}
              {item.is_free && ' · Ücretsiz'}
            </p>
          </div>
          <CalendarButton
            entry={{
              id: item.id,
              title: item.title,
              start: item.starts_on,
              end: item.ends_on,
              location: item.online ? 'Çevrim içi' : [item.venue, item.city].filter(Boolean).join(', '),
              url: item.url,
            }}
          />
        </li>
      ))}
    </ul>
  )
}
