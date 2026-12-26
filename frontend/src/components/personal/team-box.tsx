import { NewsRows } from '@/components/news/news-rows'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { ChannelNote } from '@/components/sports/channel-note'
import { MatchList } from '@/components/sports/match-list'
import { useSports, useWordNews } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { Sports } from '@/types/api'
import type { Display } from '@/utils/display'
import { isAwaitingScore, resultsOf, SPORTS, upcomingOf, type Fixture } from '@/utils/sports'
import { isSameClub } from '@/utils/teams'
import { TeamPicker } from './team-picker'

const Heading = ({ children }: { children: string }) => (
  <h3 className="mt-3 mb-1 text-xs font-semibold text-muted-foreground first:mt-0">{children}</h3>
)

/** Takımın her branştaki ilk maçı ve son sonucu. */
function matchesOf({ leagues }: Sports, team: string) {
  const isOwn = ({ home, away }: Fixture) => isSameClub(home.name, team) || isSameClub(away.name, team)
  const bySport = SPORTS.map(({ id }) => leagues.filter(({ sport }) => sport === id))
  return {
    next: bySport.flatMap(
      (own) => upcomingOf(own).find((match) => isOwn(match) && !isAwaitingScore(match)) ?? [],
    ),
    last: bySport.flatMap((own) => resultsOf(own).find(isOwn) ?? []),
  }
}

function Fixtures({ team, display }: { team: string; display: Display }) {
  return (
    <QueryState query={useSports()} skeleton={<ListSkeleton rows={2} />}>
      {({ data, sources }) => {
        const { next, last } = matchesOf(data, team)
        const show = (label: string, matches: Fixture[]) =>
          matches.length > 0 && (
            <>
              <Heading>{label}</Heading>
              <MatchList matches={matches} withLeague withBadges={display.images} />
            </>
          )
        return (
          <>
            {show('Sıradaki maç', next)}
            {show('Son sonuç', last)}
            {next.length + last.length === 0 && !data.pending && (
              <EmptyState sources={sources}>Fikstürde {team} maçı yok.</EmptyState>
            )}
            {data.pending && (
              <p role="status" className="mt-2 text-xs text-muted-foreground">
                Ligler yükleniyor…
              </p>
            )}
            {display.footer && <ChannelNote matches={next} />}
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}

function TeamNews({ team, display }: { team: string; display: Display }) {
  return (
    <QueryState query={useWordNews([team], 'sports')} skeleton={<ListSkeleton rows={2} />}>
      {({ data, sources }) =>
        data.items.length === 0 ? (
          <EmptyState sources={sources}>Son spor haberlerinde {team} geçmiyor.</EmptyState>
        ) : (
          <NewsRows items={data.items.slice(0, display.count)} display={display} />
        )
      }
    </QueryState>
  )
}

export function TeamBox({ display }: { display: Display }) {
  const { team } = useSettings().settings
  if (!team) return <TeamPicker />
  return (
    <>
      <Fixtures team={team} display={display} />
      <div className="mt-3 border-t pt-3">
        <Heading>Haberler</Heading>
        <TeamNews team={team} display={display} />
      </div>
    </>
  )
}
