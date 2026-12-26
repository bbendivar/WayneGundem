import type { ReactNode } from 'react'
import { EventList } from '@/components/calendar/event-list'
import { GameGrid } from '@/components/games/game-grid'
import { GiveawayGrid } from '@/components/games/giveaway-grid'
import { PriceList } from '@/components/games/price-list'
import { NewsGrid } from '@/components/news/news-card'
import { Block } from '@/components/shared/block'
import { SourceFooter, SourceProblems } from '@/components/shared/source-info'
import { EmptyState } from '@/components/shared/states'
import type { SearchResults as Results, SourceRef, SourceStatus } from '@/types/api'
import { failedOf, sourcesOf } from '@/utils/sources'

export function SearchResults({
  results,
  sources,
}: {
  results: Results
  sources: SourceStatus[]
}) {
  const section = <T extends { source: SourceRef }>(
    title: string,
    items: T[],
    render: (items: T[]) => ReactNode,
  ) =>
    items.length > 0 && (
      <Block title={`${title} (${items.length})`}>
        {render(items)}
        <SourceFooter sources={sourcesOf(items, sources)} />
      </Block>
    )

  const { news, games, prices, deals, giveaways, calendar } = results
  const isEmpty = [news, games, prices, deals, giveaways, calendar].every(
    (items) => items.length === 0,
  )

  return (
    <div className="space-y-4">
      {isEmpty ? (
        <Block title="Sonuçlar">
          <EmptyState sources={sources}>“{results.query}” için sonuç bulunamadı.</EmptyState>
          <SourceFooter sources={sources} />
        </Block>
      ) : (
        <SourceProblems sources={failedOf(sources)} />
      )}
      {section('Haberler', news, (items) => (
        <NewsGrid items={items} />
      ))}
      {section('Oyun fiyatları', prices, (items) => (
        <PriceList items={items} />
      ))}
      {section('Oyunlar', games, (items) => (
        <GameGrid items={items} />
      ))}
      {section('İndirimler', deals, (items) => (
        <GameGrid items={items} />
      ))}
      {section('Ücretsiz oyunlar', giveaways, (items) => (
        <GiveawayGrid items={items} />
      ))}
      {section('Takvim', calendar, (items) => (
        <EventList items={items} />
      ))}
    </div>
  )
}
