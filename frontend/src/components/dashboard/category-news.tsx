import { NewsRows, type NewsRow } from '@/components/news/news-rows'
import { EmptyState } from '@/components/shared/states'
import { useFeeds } from '@/hooks/queries'
import type { NewsItem, SourceStatus } from '@/types/api'
import type { Display } from '@/utils/display'
import { idAfter, type Widget } from '@/utils/widgets'

const PER_FEED = 3

const timeOf = ({ published_at }: NewsRow) => (published_at ? Date.parse(published_at) : 0)
const byTime = (a: NewsRow, b: NewsRow) => timeOf(b) - timeOf(a)

type CategoryNewsProps = {
  items: NewsItem[]
  /** Bu bölüme katılan, kullanıcının eklediği akışlar. */
  feeds?: Widget[]
  sources: SourceStatus[]
  withCategory?: boolean
  display: Display
}

export function CategoryNews({ items, feeds = [], sources, withCategory, display }: CategoryNewsProps) {
  const queries = useFeeds(feeds.map(({ id }) => idAfter('feed:', id) ?? ''))
  const extra = queries.flatMap(({ data }, index): NewsRow[] =>
    (data?.data.items ?? []).slice(0, PER_FEED).map((item) => ({
      ...item,
      id: `${feeds[index].id}:${item.id}`,
      language: data?.data.language ?? null,
      source: { id: feeds[index].id, name: feeds[index].title ?? '', url: data?.data.site_url ?? '' },
    })),
  )
  // Seyrek yazan site de görünsün diye katılan akışlara listenin yarısına kadar yer ayrılır.
  const own = extra.sort(byTime).slice(0, Math.ceil(display.count / 2))
  // Sunucu kaynakları dengelemek için sırayı değiştirebilir; en yeniler öne alınır.
  const rows = [...items.slice(0, display.count - own.length), ...own].sort(byTime)
  const failed = feeds.filter((_, index) => queries[index].isError)
  return (
    <>
      {rows.length === 0 ? (
        <EmptyState sources={sources}>Şu anda haber yok.</EmptyState>
      ) : (
        <NewsRows items={rows} withCategory={withCategory} display={display} />
      )}
      {failed.length > 0 && (
        <p className="mt-2 text-xs text-destructive">
          Ulaşılamayan kaynak: {failed.map(({ title }) => title).join(', ')}
        </p>
      )}
    </>
  )
}
