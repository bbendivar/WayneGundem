import { cn } from 'cn'
import { SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { LeaderboardTable } from '@/components/ai/leaderboard-table'
import { NewModelGrid } from '@/components/ai/model-cards'
import { AstrologyWidget } from '@/components/astrology/astrology-widget'
import { EventList } from '@/components/calendar/event-list'
import { GoldBars } from '@/components/economy/gold-bars'
import { RateChips, RateList, RateListNote } from '@/components/economy/rates'
import { HappeningList } from '@/components/events/happening-list'
import { NewsRows } from '@/components/news/news-rows'
import { FollowedNews } from '@/components/personal/followed-news'
import { TeamBox } from '@/components/personal/team-box'
import { WeatherBox } from '@/components/personal/weather-box'
import { SavedItems } from '@/components/saved/saved-items'
import { Wishlist } from '@/components/saved/wishlist'
import { Block } from '@/components/shared/block'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, ListSkeleton, QueryState } from '@/components/shared/states'
import { QuakesWidget } from '@/components/quakes/quake-list'
import { MoviesWidget, SeriesWidget } from '@/components/screen/screen-items'
import { Formula1Widget } from '@/components/sports/formula1'
import { TableWidget } from '@/components/sports/league-table'
import { Button } from '@/components/ui/button'
import { Videos } from '@/components/videos/videos'
import { useAi, useEconomy, useFeed, useHappenings, useSocial, useSourceNews } from '@/hooks/queries'
import { SourceLineContext } from '@/hooks/source-line'
import { useSettings } from '@/hooks/use-settings'
import type { Dashboard, SourceRef, SourceStatus } from '@/types/api'
import { displayOf, type Display } from '@/utils/display'
import { pickRates, ratesTitle, rateSourceIds } from '@/utils/rates'
import { sourcesOf } from '@/utils/sources'
import { categoryOf, idAfter, metaOf, type Widget } from '@/utils/widgets'
import { CategoryNews } from './category-news'
import { FixturesWidget, MatchesWidget } from './match-widgets'
import { TrendingList } from './trending-list'
import { DealItems, GiveawayItems, TrendItems } from './widget-items'

type WithDisplay = { display: Display }

function Rates({ display }: WithDisplay) {
  const { rates: codes } = useSettings().settings
  const query = useEconomy()
  if (codes.length === 0) {
    return <EmptyState>Hiçbir kur seçili değil. Bu bölümün ayarlarından seçebilirsiniz.</EmptyState>
  }
  return (
    <QueryState query={query} skeleton={<ListSkeleton rows={Math.min(codes.length, 5)} />}>
      {({ data, sources }) => {
        const economy = pickRates(data, codes)
        const own = sources.filter(({ id }) => rateSourceIds(codes).includes(id))
        return (
          <>
            {economy.rates.length + economy.metals.length === 0 ? (
              <EmptyState sources={own}>Kur bilgisi yok.</EmptyState>
            ) : (
              <>
                {display.labels ? (
                  <div className="list-columns">
                    <RateList economy={economy} withChart={display.chart} />
                  </div>
                ) : (
                  <RateChips economy={economy} />
                )}
                {display.footer && <RateListNote economy={economy} />}
              </>
            )}
            <SourceFooter sources={own} />
          </>
        )
      }}
    </QueryState>
  )
}

function Searches({ display }: WithDisplay) {
  return (
    <QueryState query={useSocial()} skeleton={<GridSkeleton />}>
      {({ data, sources }) => {
        const items = data.platforms.find(({ id }) => id === 'google_trends')?.items ?? []
        const own = sources.filter(({ id }) => id === 'google_trends')
        return (
          <>
            {items.length === 0 ? (
              <EmptyState sources={own}>Şu anda trend yok.</EmptyState>
            ) : (
              <TrendItems items={items.slice(0, display.count)} display={display} />
            )}
            <SourceFooter sources={own} />
          </>
        )
      }}
    </QueryState>
  )
}

function AiStatus() {
  return (
    <QueryState query={useAi()} skeleton={<ListSkeleton rows={6} />}>
      {({ data, sources }) => {
        const board = data.leaderboards[0]
        const only = (id: string) => sources.filter((source) => source.id === id)
        return (
          <>
            <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
              <div className="min-w-0">
                <h3 className="mb-2 font-semibold">
                  {board ? `En iyi ${board.label.toLocaleLowerCase('tr')} modelleri` : 'Sıralama'}
                </h3>
                {board ? (
                  <LeaderboardTable board={board} limit={5} />
                ) : (
                  <EmptyState sources={only('arena')}>Sıralama şu anda yok.</EmptyState>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="mb-2 font-semibold">Yeni çıkanlar</h3>
                {data.new_models.length > 0 ? (
                  <NewModelGrid models={data.new_models.slice(0, 4)} compact />
                ) : (
                  <EmptyState sources={only('openrouter')}>Yeni model bilgisi yok.</EmptyState>
                )}
              </div>
            </div>
            <SourceFooter sources={[...only('arena'), ...only('openrouter')]} />
          </>
        )
      }}
    </QueryState>
  )
}

/** Hazır yayıncılardan biri. */
function SourceNews({ id, display }: WithDisplay & { id: string }) {
  return (
    <QueryState query={useSourceNews(id)}>
      {({ data, sources }) => {
        const own = sources.filter((source) => source.id === id)
        return (
          <>
            {data.items.length === 0 ? (
              <EmptyState sources={own}>Şu anda haber yok.</EmptyState>
            ) : (
              <NewsRows items={data.items.slice(0, display.count)} withCategory display={display} />
            )}
            <SourceFooter sources={own} />
          </>
        )
      }}
    </QueryState>
  )
}

/** Kullanıcının adresiyle eklediği akış. */
function FeedNews({ url, display }: WithDisplay & { url: string }) {
  return (
    <QueryState query={useFeed(url)}>
      {({ data, sources }) => (
        <>
          {data.items.length === 0 ? (
            <EmptyState>Bu kaynakta haber yok.</EmptyState>
          ) : (
            <NewsRows
              items={data.items
                .slice(0, display.count)
                .map((item) => ({ ...item, language: data.language, feed: data.title }))}
              display={display}
            />
          )}
          <SourceFooter sources={sources} />
        </>
      )}
    </QueryState>
  )
}

function Happenings() {
  return (
    <QueryState query={useHappenings()}>
      {({ data, sources }) => (
        <>
          {data.items.length === 0 ? (
            <EmptyState sources={sources}>Yaklaşan etkinlik yok.</EmptyState>
          ) : (
            <div className="list-columns">
              <HappeningList items={data.items.slice(0, 5)} />
            </div>
          )}
          <SourceFooter sources={sources} />
        </>
      )}
    </QueryState>
  )
}

type DashboardProps = {
  data: Dashboard
  sources: SourceStatus[]
  /** Bu bölüme katılan akışlar. */
  feeds: Widget[]
}

function WidgetContent({ widget, data, sources, feeds }: DashboardProps & { widget: Widget }) {
  const { id } = widget
  const display = displayOf(widget)
  const list = <T extends { source: SourceRef }>(
    items: T[],
    emptyText: string,
    render: (items: T[]) => ReactNode,
  ) =>
    items.length === 0 ? (
      <EmptyState sources={sources}>{emptyText}</EmptyState>
    ) : (
      <>
        {render(items)}
        <SourceFooter sources={sourcesOf(items, sources)} />
      </>
    )

  const source = idAfter('source:', id)
  if (source) return <SourceNews id={source} display={display} />
  const feed = idAfter('feed:', id)
  if (feed) return <FeedNews url={feed} display={display} />
  const category = categoryOf(id)
  if (category) {
    const items = data.sections.find((section) => section.category === category)?.items ?? []
    return <CategoryNews items={items} feeds={feeds} sources={sources} display={display} />
  }

  switch (id) {
    case 'latest':
      return <CategoryNews items={data.latest} sources={sources} withCategory display={display} />
    case 'top':
      return data.top_stories.length === 0 ? (
        <EmptyState sources={sources}>Şu anda birden çok yayıncının yazdığı haber yok.</EmptyState>
      ) : (
        <NewsRows items={data.top_stories.slice(0, display.count)} withCategory display={display} />
      )
    case 'table':
      return <TableWidget leagueId={display.league} />
    case 'f1':
      return <Formula1Widget />
    case 'quakes':
      return <QuakesWidget display={display} />
    case 'astrology':
      return <AstrologyWidget />
    case 'videos':
      return <Videos display={display} />
    case 'series':
      return <SeriesWidget display={display} />
    case 'movies':
      return <MoviesWidget display={display} />
    case 'weather':
      return <WeatherBox />
    case 'followed':
      return <FollowedNews display={display} />
    case 'team':
      return <TeamBox display={display} />
    case 'happenings':
      return <Happenings />
    case 'wishlist':
      return <Wishlist />
    case 'saved':
      return <SavedItems limit={display.count} display={display} />
    case 'rates':
      return <Rates display={display} />
    case 'matches':
      return <MatchesWidget display={display} />
    case 'fixtures':
      return <FixturesWidget display={display} />
    case 'trending':
      return data.trending.length === 0 ? (
        <EmptyState sources={sources}>Şu anda bu koşulu sağlayan terim yok.</EmptyState>
      ) : (
        <div className="list-columns">
          <TrendingList topics={data.trending} />
        </div>
      )
    case 'events':
      return list(data.upcoming_events, 'Yaklaşan etkinlik yok.', (items) => (
        <div className="list-columns">
          <EventList items={items} />
        </div>
      ))
    case 'social':
      return <Searches display={display} />
    case 'ai':
      return <AiStatus />
    case 'giveaways':
      return list(data.giveaways.slice(0, display.count), 'Şu anda ücretsiz oyun yok.', (items) => <GiveawayItems items={items} display={display} />)
    case 'deals':
      return list(data.deals.slice(0, display.count), 'Şu anda indirim yok.', (items) => <DealItems items={items} display={display} />)
  }
  return null
}

type WidgetBlockProps = DashboardProps & {
  widget: Widget
  isEditing: boolean
  onEdit: () => void
}

/** Ana sayfadaki tek bir bölüm; ayar düğmesi bölümün kendi ayarlarını açar. */
export function WidgetBlock({ widget, data, sources, feeds, isEditing, onEdit }: WidgetBlockProps) {
  const { rates, team } = useSettings().settings
  const { header, footer } = displayOf(widget)
  const meta = metaOf(widget)
  if (widget.id === 'rates') {
    meta.title = ratesTitle(rates)
    if (rates.includes('XAU')) meta.icon = GoldBars
  }
  if (widget.id === 'team' && team) meta.title = team
  return (
    <Block
      {...meta}
      hideHeader={!header}
      className={cn(isEditing && 'ring-2 ring-primary')}
      action={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`${meta.title} ayarları`}
          title="Bu bölümü özelleştir"
          className={cn('rounded-full text-muted-foreground', header && '-mr-2')}
          onClick={onEdit}
        >
          <SlidersHorizontal />
        </Button>
      }
    >
      <div className="@container">
        <SourceLineContext value={footer}>
          <WidgetContent widget={widget} data={data} sources={sources} feeds={feeds} />
        </SourceLineContext>
      </div>
    </Block>
  )
}
