import { CalendarButton } from '@/components/shared/calendar-button'
import { ExternalLink } from '@/components/shared/external-link'
import type { CalendarEvent } from '@/types/api'
import { formatShortDay, formatWeekday } from '@/utils/format'
import { KIND_LABELS } from '@/utils/labels'

export function EventList({ items }: { items: CalendarEvent[] }) {
  return (
    <ul className="divide-y">
      {items.map((event) => {
        const isRange = event.end_date !== null && event.end_date !== event.date
        return (
          <li key={event.id} className="flex gap-3 py-2.5">
            <div className="w-20 shrink-0 text-sm">
              <time dateTime={event.date} className="block font-semibold tabular-nums">
                {formatShortDay(event.date)}
              </time>
              <span className="text-xs text-muted-foreground">
                {isRange && event.end_date
                  ? `– ${formatShortDay(event.end_date)}`
                  : formatWeekday(event.date)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm leading-snug font-medium break-words">
                {event.url ? (
                  <ExternalLink href={event.url} className="underline-offset-2 hover:underline">
                    {event.title}
                  </ExternalLink>
                ) : (
                  event.title
                )}
              </h3>
              <p className="text-xs text-muted-foreground">
                {KIND_LABELS[event.kind]}
                {event.note && ` · ${event.note}`}
              </p>
            </div>
            <CalendarButton
              entry={{
                id: event.id,
                title: event.title,
                start: event.date,
                end: event.end_date ?? event.date,
                url: event.url ?? undefined,
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}
