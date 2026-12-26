import { cn } from 'cn'
import { Tv } from 'lucide-react'
import { CalendarButton } from '@/components/shared/calendar-button'
import { ExternalLink } from '@/components/shared/external-link'
import { RemoteImage } from '@/components/shared/remote-image'
import type { Match } from '@/types/api'
import { formatClock } from '@/utils/format'
import { matchEntry } from '@/utils/ics'
import { isAwaitingScore, sportOf, type Fixture } from '@/utils/sports'

type SideProps = { team: Match['home']; score: number | null; isWinner: boolean; withBadge: boolean }

function Side({ team, score, isWinner, withBadge }: SideProps) {
  return (
    <span className="flex items-center gap-2">
      {withBadge && (team.badge_url ? (
        <RemoteImage src={team.badge_url} className="size-5 shrink-0 rounded-none bg-transparent object-contain" />
      ) : (
        <span aria-hidden="true" className="size-5 shrink-0 rounded-full bg-accent" />
      ))}
      <span className={cn('min-w-0 flex-1 truncate', isWinner && 'font-bold')}>{team.name}</span>
      {score !== null && <span className="font-bold tabular-nums">{score}</span>}
    </span>
  )
}

function statusText(match: Match, now = new Date()) {
  if (match.status === 'live') return 'Oynanıyor'
  if (match.status === 'finished') return 'Bitti'
  if (match.status === 'postponed') return 'Ertelendi'
  // Kaynak skoru geç girebilir; başlamış maç "gelecek" gibi gösterilmez.
  return new Date(match.starts_at) < now ? 'Skor bekleniyor' : null
}

function League({ league: { name, sport }, withSport }: { league: Fixture['league']; withSport: boolean }) {
  if (!withSport) return name
  const { icon: Icon, label } = sportOf(sport)
  return (
    <span className="flex items-start gap-1">
      <Icon aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
      <span className="min-w-0">
        <span className="sr-only">{label}: </span>
        {name}
      </span>
    </span>
  )
}

type MatchListProps = {
  matches: Fixture[]
  /** Hafta yerine branş ve lig yazılır. */
  withLeague?: boolean
  /** Liste zaten branş başlığı altındaysa kapatılır. */
  withSport?: boolean
  withBadges?: boolean
  withChannels?: boolean
  /** Gün başlıkta yazıyorsa yalnızca saat gösterilir. */
  timeOnly?: boolean
}

export function MatchList({
  matches,
  withLeague = false,
  withSport = true,
  withBadges = true,
  withChannels = true,
  timeOnly = false,
}: MatchListProps) {
  return (
    <ul className="divide-y">
      {matches.map((match) => {
        const { home_score: home, away_score: away, league } = match
        const status = statusText(match)
        const hasScore = match.status === 'finished' || match.status === 'live'
        const isFinal = match.status === 'finished' && home !== null && away !== null
        const channels = match.status === 'finished' || isAwaitingScore(match) || !withChannels ? [] : league.broadcasters
        return (
          <li key={match.id} className="relative flex break-inside-avoid items-center gap-3 py-2 text-sm hover:bg-accent">
            <div className="w-24 shrink-0 text-xs text-muted-foreground">
              <time dateTime={match.starts_at} className="block font-semibold text-foreground tabular-nums">
                {formatClock(match.starts_at, timeOnly ? new Date(match.starts_at) : undefined)}
              </time>
              {withLeague ? (
                <League league={league} withSport={withSport} />
              ) : (
                // 100 ve üstü, kaynağın eleme turu kodlarıdır; hafta değildir.
                match.round !== null && match.round < 100 && `${match.round}. hafta`
              )}
              {status && (
                <span className={cn('block', match.status === 'live' && 'font-semibold text-destructive')}>
                  {status}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <ExternalLink
                href={match.url}
                className="grid grid-cols-1 gap-1 after:absolute after:inset-0 after:content-['']"
              >
                <Side team={match.home} score={hasScore ? home : null} isWinner={isFinal && home > away} withBadge={withBadges} />
                <Side team={match.away} score={hasScore ? away : null} isWinner={isFinal && away > home} withBadge={withBadges} />
              </ExternalLink>
              {channels.length > 0 && (
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Tv aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="sr-only">Yayıncı: </span>
                  {channels.join(', ')}
                </p>
              )}
            </div>
            {match.status === 'scheduled' && !status && (
              <CalendarButton entry={matchEntry(match)} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
