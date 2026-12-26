import { cn } from 'cn'
import { LeaderboardTable } from '@/components/ai/leaderboard-table'
import { NewModelGrid, OpenModelGrid } from '@/components/ai/model-cards'
import { NewsGrid } from '@/components/news/news-card'
import { NewsRows } from '@/components/news/news-rows'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { TabLinks } from '@/components/shared/tab-links'
import { useAi } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import type { Ai, SourceStatus } from '@/types/api'
import { sourcesOf } from '@/utils/sources'

function AiBlocks({ data, sources }: { data: Ai; sources: SourceStatus[] }) {
  const { text } = useUrlFilters()
  const board = data.leaderboards.find(({ id }) => id === text('siralama')) ?? data.leaderboards[0]
  // Son beş haber sıralamanın yanında durur, kalanı aşağıda listelenir.
  const featured = data.news.slice(0, 5)
  const rest = data.news.slice(5)
  const only = (id: string) => sources.filter((source) => source.id === id)

  return (
    <div className="space-y-4">
      <div className={cn('grid items-start gap-4', featured.length > 0 && 'xl:grid-cols-[minmax(0,1fr)_21rem]')}>
      <Block title="Hangi model önde?">
        {board ? (
          <>
            <TabLinks
              label="Sıralama türü"
              tabs={data.leaderboards.map(({ id, label }) => ({
                label,
                to: `/yapay-zeka?siralama=${id}`,
                active: id === board.id,
              }))}
            />
            <LeaderboardTable board={board} />
          </>
        ) : (
          <EmptyState sources={only('arena')}>Sıralama şu anda yok.</EmptyState>
        )}
        <SourceFooter sources={only('arena')} />
      </Block>
      {featured.length > 0 && (
        <Block title="Son haberler">
          <NewsRows items={featured} />
          <SourceFooter sources={sourcesOf(featured, sources)} />
        </Block>
      )}
      </div>
      <Block
        title="Yeni çıkan modeller"
        description="OpenRouter kataloğuna son eklenenler. Tarih eklenme günüdür, fiyatlar milyon token başınadır. Zekâ endeksi Artificial Analysis’e aittir."
      >
        {data.new_models.length === 0 ? (
          <EmptyState sources={only('openrouter')}>Yeni model bilgisi yok.</EmptyState>
        ) : (
          <NewModelGrid models={data.new_models.slice(0, 12)} />
        )}
        <SourceFooter sources={only('openrouter')} />
      </Block>
      <Block title="İlgi gören açık modeller" description="Hugging Face’te şu anda öne çıkanlar.">
        {data.open_models.length === 0 ? (
          <EmptyState sources={only('huggingface')}>Açık model bilgisi yok.</EmptyState>
        ) : (
          <OpenModelGrid models={data.open_models} />
        )}
        <SourceFooter sources={only('huggingface')} />
      </Block>
      {(rest.length > 0 || featured.length === 0) && <Block title="Diğer yapay zekâ haberleri" more={{ to: '/teknoloji?topic=ai', label: 'Tümü' }}>
        {rest.length === 0 ? (
          <EmptyState>Şu anda yapay zekâ haberi yok.</EmptyState>
        ) : (
          <NewsGrid items={rest} />
        )}
        <SourceFooter sources={sourcesOf(rest, sources)} />
      </Block>}
    </div>
  )
}

export function AiPage() {
  return (
    <>
      <PageHeader title="Yapay zekâ">Yeni modeller, güncel sıralamalar ve haberler.</PageHeader>
      <QueryState
        query={useAi()}
        skeleton={
          <div className="glass rounded-[1.75rem] p-5">
            <ListSkeleton rows={10} />
          </div>
        }
      >
        {({ data, sources }) => <AiBlocks data={data} sources={sources} />}
      </QueryState>
    </>
  )
}
