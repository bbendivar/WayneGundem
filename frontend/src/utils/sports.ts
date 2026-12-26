import { Basketball, Goal, Volleyball, type LucideIcon } from 'lucide-react'
import type { League, Match, Sport } from '@/types/api'
import type { Display } from './display'
import { toIstanbulDay } from './format'
import { matchesTeams } from './teams'

export const SPORTS: { id: Sport; label: string; icon: LucideIcon }[] = [
  { id: 'football', label: 'Futbol', icon: Goal },
  { id: 'basketball', label: 'Basketbol', icon: Basketball },
  { id: 'volleyball', label: 'Voleybol', icon: Volleyball },
]
export const sportOf = (id: Sport) => SPORTS.find((sport) => sport.id === id) ?? SPORTS[0]

/** Ligini de taşıyan maç; farklı liglerin maçları tek listede gösterilebilsin diye. */
export type Fixture = Match & { league: Pick<League, 'id' | 'name' | 'sport' | 'broadcasters'> }

const withLeague = (leagues: League[], key: 'upcoming' | 'results'): Fixture[] =>
  leagues.flatMap((league) => league[key].map((match) => ({ ...match, league })))

const time = ({ starts_at }: Match) => Date.parse(starts_at)

const LATE_MS = 2 * 60 * 60_000
/** Başlayalı 2 saati geçmiş ama kaynağın skorunu hâlâ girmediği maç. */
export const isAwaitingScore = (match: Match, now = Date.now()) =>
  match.status === 'scheduled' && time(match) < now - LATE_MS

/** Yakından uzağa. */
export const upcomingOf = (leagues: League[]) =>
  withLeague(leagues, 'upcoming').sort((a, b) => time(a) - time(b))
/** Yeniden eskiye. */
export const resultsOf = (leagues: League[]) =>
  withLeague(leagues, 'results').sort((a, b) => time(b) - time(a))

/** Bölüm ayarına göre lig ve takım süzgeci. */
export function pickLeagues(leagues: League[], { hiddenLeagues, teams }: Pick<Display, 'hiddenLeagues' | 'teams'>) {
  return leagues
    .filter(({ id }) => !hiddenLeagues.includes(id))
    .map((league) => {
      const keep = (match: Match) => matchesTeams(teams, league.id, match)
      return { ...league, upcoming: league.upcoming.filter(keep), results: league.results.filter(keep) }
    })
}

/** Sıralı maçları Türkiye saatine göre günlere ayırır. */
export function byDay(matches: Fixture[]) {
  const days = new Map<string, Fixture[]>()
  for (const match of matches) {
    const day = toIstanbulDay(new Date(match.starts_at))
    days.set(day, [...(days.get(day) ?? []), match])
  }
  return [...days].map(([day, items]) => ({ day, items }))
}
