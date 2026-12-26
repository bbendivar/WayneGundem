import { NewsRows } from '@/components/news/news-rows'
import { EmptyState, QueryState } from '@/components/shared/states'
import { useWordNews } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { Display } from '@/utils/display'
import { FollowedWords } from './word-editor'

/** Takip edilen kelimelerden biri geçen haberler. */
export function FollowedNews({ display }: { display: Display }) {
  const { followed } = useSettings().settings
  const query = useWordNews(followed)
  if (followed.length === 0) return <FollowedWords />
  return (
    <QueryState query={query}>
      {({ data, sources }) =>
        data.items.length === 0 ? (
          <EmptyState sources={sources}>Son haberlerde “{followed.join(', ')}” geçmiyor.</EmptyState>
        ) : (
          <NewsRows items={data.items.slice(0, display.count)} withCategory display={display} />
        )
      }
    </QueryState>
  )
}
