import type { ReactNode } from 'react'
import { GameGrid } from '@/components/games/game-grid'
import { GiveawayGrid } from '@/components/games/giveaway-grid'
import { PriceList } from '@/components/games/price-list'
import { NewsGrid } from '@/components/news/news-card'
import { SearchForm } from '@/components/search/search-form'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import { TabLinks } from '@/components/shared/tab-links'
import {
  useDeals,
  useFreeGames,
  useGames,
  useGameSearch,
  useUpcomingGames,
} from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import type { SourceStatus } from '@/types/api'

function Items<T>({
  items,
  sources,
  emptyText,
  children,
}: {
  items: T[]
  sources: SourceStatus[]
  emptyText: string
  children: (items: T[]) => ReactNode
}) {
  return (
    <>
      {items.length === 0 ? (
        <EmptyState sources={sources}>{emptyText}</EmptyState>
      ) : (
        children(items)
      )}
      <SourceFooter sources={sources} />
    </>
  )
}

function GamesNews() {
  return (
    <Block title="Oyun haberleri" more={{ to: '/haberler?category=gaming', label: 'Filtrele' }}>
      <QueryState query={useGames()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => (
          <Items items={data.news} sources={sources} emptyText="Şu anda oyun haberi yok.">
            {(items) => <NewsGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function NewReleases() {
  return (
    <Block title="Yeni çıkanlar">
      <QueryState query={useGames()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => (
          <Items items={data.new_releases} sources={sources} emptyText="Yeni çıkan oyun yok.">
            {(items) => <GameGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function TopSellers() {
  return (
    <Block title="Çok satanlar">
      <QueryState query={useGames()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => (
          <Items items={data.top_sellers} sources={sources} emptyText="Çok satanlar listesi boş.">
            {(items) => <GameGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function Upcoming() {
  return (
    <Block title="Yakında çıkacaklar">
      <QueryState query={useUpcomingGames()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => (
          <Items items={data.items} sources={sources} emptyText="Yakında çıkacak oyun yok.">
            {(items) => <GameGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function FreeGames() {
  return (
    <Block title="Ücretsiz oyunlar">
      <QueryState query={useFreeGames()}>
        {({ data, sources }) => (
          <Items items={data.items} sources={sources} emptyText="Şu anda ücretsiz oyun yok.">
            {(items) => <GiveawayGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function Deals() {
  return (
    <Block title="İndirimler">
      <QueryState query={useDeals()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => (
          <Items items={data.items} sources={sources} emptyText="Şu anda indirim yok.">
            {(items) => <GameGrid items={items} />}
          </Items>
        )}
      </QueryState>
    </Block>
  )
}

function PriceSearch() {
  const { text, update } = useUrlFilters()
  const q = text('q') ?? ''
  const canSearch = q.length >= 2 && q.length <= 100
  const query = useGameSearch(q, canSearch)
  return (
    <div className="space-y-4">
      <SearchForm
        label="Oyun fiyatı ara"
        placeholder="Oyun adı"
        value={q}
        onSearch={(value) => update({ q: value })}
      />
      {canSearch ? (
        <Block title={`“${q}” fiyatları`}>
          <QueryState query={query}>
            {({ data, sources }) => (
              <>
                {data.prices.length === 0 ? (
                  <EmptyState sources={sources}>Bu oyun için fiyat bulunamadı.</EmptyState>
                ) : (
                  <PriceList items={data.prices} />
                )}
                {data.games.length > 0 && (
                  <>
                    <h2 className="mt-5 mb-2 text-base font-semibold">Eşleşen oyunlar</h2>
                    <GameGrid items={data.games} />
                  </>
                )}
                <SourceFooter sources={sources} />
              </>
            )}
          </QueryState>
        </Block>
      ) : (
        <p className="text-sm text-muted-foreground">
          Mağaza fiyatlarını ve bilinen en düşük fiyatı görmek için oyun adını yazın (2–100
          karakter).
        </p>
      )}
    </div>
  )
}

const TABS = [
  { id: 'haberler', label: 'Haberler', Content: GamesNews },
  { id: 'yeni', label: 'Yeni çıkanlar', Content: NewReleases },
  { id: 'cok-satanlar', label: 'Çok satanlar', Content: TopSellers },
  { id: 'yakinda', label: 'Yakında', Content: Upcoming },
  { id: 'ucretsiz', label: 'Ücretsiz', Content: FreeGames },
  { id: 'indirimler', label: 'İndirimler', Content: Deals },
  { id: 'fiyat', label: 'Fiyat ara', Content: PriceSearch },
]

export function GamesPage() {
  const { text } = useUrlFilters()
  const active = TABS.find((tab) => tab.id === text('tab')) ?? TABS[0]
  return (
    <>
      <PageHeader title="Oyunlar" />
      <TabLinks
        label="Oyun bölümleri"
        tabs={TABS.map(({ id, label }) => ({
          label,
          to: `/oyunlar?tab=${id}`,
          active: id === active.id,
        }))}
      />
      <active.Content />
    </>
  )
}
