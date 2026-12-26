import { Block } from '@/components/shared/block'
import { DateRangeFilter, FilterBar, SelectFilter } from '@/components/shared/filters'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { useNews } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import type { Category, Topic } from '@/types/api'
import { NewsGrid } from './news-card'

type NewsBrowserProps = {
  title: string
  path?: '/news' | '/technology'
  category?: Category
  topic?: Topic
}

/** Kaynak ve tarih filtreli, sayfa sayfa yüklenen haber listesi. */
export function NewsBrowser({ title, path = '/news', category, topic }: NewsBrowserProps) {
  const { text, date, update } = useUrlFilters()
  const source = text('source')
  const from = date('from')
  const to = date('to')
  const query = useNews(path, { category, topic, source, from, to })
  const hasFilter = Boolean(source || from || to)
  const availableSources = query.data?.pages[0].data.available_sources ?? []

  return (
    <>
      <FilterBar
        onClear={
          hasFilter
            ? () => update({ source: undefined, from: undefined, to: undefined })
            : undefined
        }
      >
        <SelectFilter
          label="Kaynak"
          allLabel="Tüm kaynaklar"
          value={source}
          options={availableSources.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(value) => update({ source: value })}
        />
        <DateRangeFilter from={from} to={to} onChange={update} />
      </FilterBar>
      <Block title={title}>
        <QueryState query={query} skeleton={<GridSkeleton />}>
          {({ pages }) => {
            const { data, sources } = pages[pages.length - 1]
            // Sayfalar arasında yeni haber gelirse aynı öğe iki kez dönebilir.
            const items = [
              ...new Map(
                pages.flatMap((page) => page.data.items).map((item) => [item.id, item]),
              ).values(),
            ]
            return (
              <>
                {items.length === 0 ? (
                  <EmptyState sources={sources}>
                    {hasFilter ? 'Bu filtrelere uyan haber yok.' : 'Şu anda haber yok.'}
                  </EmptyState>
                ) : (
                  <>
                    <NewsGrid items={items} />
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {query.hasNextPage && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={query.isFetchingNextPage}
                          onClick={() => void query.fetchNextPage()}
                        >
                          {query.isFetchingNextPage ? 'Yükleniyor…' : 'Daha fazla yükle'}
                        </Button>
                      )}
                      <span aria-live="polite">
                        {data.total} haberden {items.length} tanesi gösteriliyor
                      </span>
                    </div>
                  </>
                )}
                <SourceFooter sources={sources} />
              </>
            )
          }}
        </QueryState>
      </Block>
    </>
  )
}
