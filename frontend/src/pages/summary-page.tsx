import { CalendarDays, CloudSun, Gift, Layers, Trophy, Wallet } from 'lucide-react'
import { EventList } from '@/components/calendar/event-list'
import { GiveawayItems } from '@/components/dashboard/widget-items'
import { RateList } from '@/components/economy/rates'
import { NewsRows } from '@/components/news/news-rows'
import { WeatherBox } from '@/components/personal/weather-box'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { MatchList } from '@/components/sports/match-list'
import { AiSummary } from '@/components/summary/ai-summary'
import { useDashboard, useEconomy, useSports } from '@/hooks/queries'
import { useLayouts } from '@/hooks/use-layouts'
import { useSettings } from '@/hooks/use-settings'
import type { Dashboard } from '@/types/api'
import { defaultDisplay, displayOf } from '@/utils/display'
import { formatToday, toIstanbulDay } from '@/utils/format'
import { pickRates, rateSourceIds, ratesTitle } from '@/utils/rates'
import { sourcesOf } from '@/utils/sources'
import { pickLeagues, resultsOf, upcomingOf } from '@/utils/sports'

const TOP_NEWS = 5
const GAMES = { ...defaultDisplay('giveaways'), view: 'slider' } as const

/** Çok yayıncının yazdıkları; yetmezse en yeni haberlerle tamamlanır. */
function topNews({ top_stories, latest }: Dashboard) {
  const others = latest.filter(({ id }) => !top_stories.some((story) => story.id === id))
  return [...top_stories, ...others].slice(0, TOP_NEWS)
}

function TodayMatches() {
  const { widgets } = useLayouts()
  // Ana sayfadaki maç bölümünün lig ve takım seçimi burada da geçerlidir.
  const display = displayOf(widgets.find(({ id }) => id === 'matches') ?? { id: 'matches' })
  return (
    <Block title="Bugünün maçları" icon={Trophy} tone="green" more={{ to: '/spor', label: 'Tümü' }}>
      <QueryState query={useSports()} skeleton={<ListSkeleton rows={3} />}>
        {({ data, sources }) => {
          const leagues = pickLeagues(data.leagues, display)
          const today = toIstanbulDay(new Date())
          const matches = [...resultsOf(leagues).reverse(), ...upcomingOf(leagues)].filter(
            ({ starts_at }) => toIstanbulDay(new Date(starts_at)) === today,
          )
          return (
            <>
              {matches.length > 0 && <MatchList matches={matches} withLeague timeOnly />}
              {matches.length === 0 && !data.pending && (
                <EmptyState sources={sources}>Takip ettiğiniz liglerde bugün maç yok.</EmptyState>
              )}
              {data.pending && (
                <p role="status" className="mt-2 text-xs text-muted-foreground">
                  Ligler yükleniyor…
                </p>
              )}
              <SourceFooter sources={sources} />
            </>
          )
        }}
      </QueryState>
    </Block>
  )
}

function Rates() {
  const { rates } = useSettings().settings
  const codes = rates.length > 0 ? rates : ['XAU', 'USD', 'EUR']
  return (
    <Block title={ratesTitle(codes)} icon={Wallet} tone="amber" more={{ to: '/ekonomi', label: 'Tümü' }}>
      <QueryState query={useEconomy()} skeleton={<ListSkeleton rows={2} />}>
        {({ data, sources }) => (
          <>
            <RateList economy={pickRates(data, codes)} />
            <SourceFooter sources={sources.filter(({ id }) => rateSourceIds(codes).includes(id))} />
          </>
        )}
      </QueryState>
    </Block>
  )
}

/** Sabah bakılacak tek ekran. */
export function SummaryPage() {
  const query = useDashboard()
  return (
    <>
      <PageHeader title="Günün özeti" eyebrow={formatToday()}>
        Hava, kurlar, bugünün maçları ve en çok yazılan haberler tek ekranda.
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Block title="Öne çıkan haberler" icon={Layers} tone="red" more={{ to: '/haberler', label: 'Tümü' }}>
            <QueryState query={query}>
              {({ data, sources }) => {
                const news = topNews(data)
                return news.length === 0 ? (
                  <EmptyState sources={sources}>Şu anda haber yok.</EmptyState>
                ) : (
                  <NewsRows items={news} withCategory />
                )
              }}
            </QueryState>
          </Block>
          <AiSummary />
          <TodayMatches />
        </div>
        <div className="space-y-4">
          <Block title="Hava durumu" icon={CloudSun} tone="blue">
            <WeatherBox />
          </Block>
          <Rates />
          <Block title="Yaklaşan günler" icon={CalendarDays} tone="teal" more={{ to: '/takvim', label: 'Takvim' }}>
            <QueryState query={query} skeleton={<ListSkeleton rows={2} />}>
              {({ data, sources }) => {
                const events = data.upcoming_events.slice(0, 3)
                return events.length === 0 ? (
                  <EmptyState sources={sources}>Yaklaşan gün yok.</EmptyState>
                ) : (
                  <>
                    <EventList items={events} />
                    <SourceFooter sources={sourcesOf(events, sources)} />
                  </>
                )
              }}
            </QueryState>
          </Block>
        </div>
        <Block
          title="Ücretsiz oyunlar"
          icon={Gift}
          tone="pink"
          more={{ to: '/oyunlar?tab=ucretsiz', label: 'Tümü' }}
          className="lg:col-span-3"
        >
          <QueryState query={query} skeleton={<ListSkeleton rows={2} />}>
            {({ data, sources }) =>
              data.giveaways.length === 0 ? (
                <EmptyState sources={sources}>Şu anda ücretsiz oyun yok.</EmptyState>
              ) : (
                <div className="@container">
                  <GiveawayItems items={data.giveaways} display={GAMES} />
                </div>
              )
            }
          </QueryState>
        </Block>
      </div>
    </>
  )
}
