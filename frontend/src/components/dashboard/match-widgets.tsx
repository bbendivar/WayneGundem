import { cn } from 'cn'
import type { ReactNode } from 'react'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { ChannelNote } from '@/components/sports/channel-note'
import { FixtureList } from '@/components/sports/fixture-list'
import { MatchList } from '@/components/sports/match-list'
import { useSports } from '@/hooks/queries'
import type { League } from '@/types/api'
import type { Display } from '@/utils/display'
import { isAwaitingScore, pickLeagues, resultsOf, SPORTS, upcomingOf } from '@/utils/sports'

/** Branş başına gösterilen en çok sonuç. */
const MAX_RESULTS = 2

/** Skoru geciken maçlar yaklaşanların yerini tutmasın; Spor sayfasında görünürler. */
const nextOf = (leagues: League[], count: number) =>
  upcomingOf(leagues).filter((match) => !isAwaitingScore(match)).slice(0, count)

type Content = { isEmpty: boolean; body: ReactNode }
type SportsDataProps = { display: Display; children: (leagues: League[]) => Content }

/** Süzülmüş ligleri verir; yükleniyor ve boş durumları iki bölüm için ortaktır. */
function SportsData({ display, children }: SportsDataProps) {
  return (
    <QueryState query={useSports()}>
      {({ data, sources }) => {
        const leagues = pickLeagues(data.leagues, display)
        const { isEmpty, body } = children(leagues)
        const isFiltered = display.teams !== 'all' || leagues.length < data.leagues.length
        return (
          <>
            {!isEmpty && body}
            {isEmpty && data.pending && <ListSkeleton />}
            {isEmpty && !data.pending && (
              <EmptyState sources={sources}>
                {isFiltered ? 'Bu seçime uyan maç yok.' : 'Şu anda maç yok.'}
              </EmptyState>
            )}
            {data.pending && (
              <p role="status" className="mt-2 text-xs text-muted-foreground">
                Diğer ligler yükleniyor…
              </p>
            )}
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}

/** Branş branş sıradaki maçlar ve son sonuçlar. */
export function MatchesWidget({ display }: { display: Display }) {
  const options = { withLeague: true, withSport: false, withBadges: display.images, withChannels: display.channels }
  return (
    <SportsData display={display}>
      {(leagues) => {
        const groups = SPORTS.map((sport) => {
          const own = leagues.filter((league) => league.sport === sport.id)
          return {
            ...sport,
            upcoming: nextOf(own, display.count),
            results: display.results ? resultsOf(own).slice(0, MAX_RESULTS) : [],
          }
        }).filter(({ upcoming, results }) => upcoming.length + results.length > 0)
        const shown = groups.flatMap(({ upcoming }) => upcoming)
        return {
          isEmpty: groups.length === 0,
          body: (
            <>
              <div
                className={cn(
                  'grid grid-cols-1 gap-x-8 gap-y-5',
                  groups.length > 1 && '@2xl:grid-cols-2',
                  groups.length > 2 && '@4xl:grid-cols-3',
                )}
              >
                {groups.map(({ id, label, icon: Icon, upcoming, results }) => (
                  <section key={id} aria-label={label} className="min-w-0">
                    <h3 className="flex items-center gap-2 border-b pb-1.5 text-sm font-bold">
                      <Icon aria-hidden="true" className="size-4 text-primary" />
                      {label}
                    </h3>
                    {upcoming.length > 0 && <MatchList matches={upcoming} {...options} />}
                    {results.length > 0 && (
                      <>
                        <h4 className="mt-2 text-xs font-semibold text-muted-foreground">Son sonuçlar</h4>
                        <MatchList matches={results} {...options} />
                      </>
                    )}
                  </section>
                ))}
              </div>
              {display.channels && display.footer && <ChannelNote matches={shown} />}
            </>
          ),
        }
      }}
    </SportsData>
  )
}

/** Gün gün maç programı. */
export function FixturesWidget({ display }: { display: Display }) {
  return (
    <SportsData display={display}>
      {(leagues) => {
        const matches = nextOf(leagues, display.count)
        return {
          isEmpty: matches.length === 0,
          body: (
            <>
              <FixtureList matches={matches} withBadges={display.images} withChannels={display.channels} />
              {display.channels && display.footer && <ChannelNote matches={matches} />}
            </>
          ),
        }
      }}
    </SportsData>
  )
}
