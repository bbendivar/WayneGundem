import { EventList } from '@/components/calendar/event-list'
import { SelectFilter, FilterBar } from '@/components/shared/filters'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { useCalendar } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { kindSchema, type CalendarEvent } from '@/types/api'
import { formatMonth } from '@/utils/format'
import { KIND_LABELS } from '@/utils/labels'

function groupByMonth(events: CalendarEvent[]) {
  const months = new Map<string, CalendarEvent[]>()
  for (const event of [...events].sort((a, b) => a.date.localeCompare(b.date))) {
    const label = formatMonth(event.date)
    months.set(label, [...(months.get(label) ?? []), event])
  }
  return [...months]
}

export function CalendarPage() {
  const { oneOf, update } = useUrlFilters()
  const kind = oneOf('kind', kindSchema)
  const query = useCalendar(kind)
  return (
    <>
      <PageHeader title="Takvim">Bugünden itibaren bir yıl.</PageHeader>
      <FilterBar>
        <SelectFilter
          label="Tür"
          allLabel="Tüm türler"
          value={kind}
          options={kindSchema.options.map((value) => ({ value, label: KIND_LABELS[value] }))}
          onChange={(value) => update({ kind: value })}
        />
      </FilterBar>
      <QueryState
        query={query}
        skeleton={
          <div className="glass rounded-[1.75rem] p-4">
            <ListSkeleton rows={8} />
          </div>
        }
      >
        {({ data, sources }) => (
          <>
            {data.items.length === 0 ? (
              <EmptyState sources={sources}>Bu aralıkta etkinlik yok.</EmptyState>
            ) : (
              <div className="grid items-start gap-4 md:grid-cols-2">
                {groupByMonth(data.items).map(([month, events]) => (
                  <Block key={month} title={month}>
                    <EventList items={events} />
                  </Block>
                ))}
              </div>
            )}
            <SourceFooter sources={sources} />
          </>
        )}
      </QueryState>
    </>
  )
}
