import { expect, it } from 'vitest'
import { match } from '@/test/fixtures'
import type { League, Match } from '@/types/api'
import { byDay, isAwaitingScore, pickLeagues, upcomingOf } from './sports'

const game = (id: string, starts_at: string) => ({ ...match, id, starts_at }) as Match
const league = (id: string, sport: League['sport'], upcoming: Match[]): League => ({
  id, name: id, sport, broadcasters: [], upcoming, results: [], table: null,
})

it('liglerin maçlarını tek sırada, Türkiye gününe göre ayırır', () => {
  const leagues = [
    league('a', 'football', [game('2', '2027-01-02T21:30:00Z')]),
    league('b', 'volleyball', [game('1', '2027-01-02T10:00:00Z')]),
  ]
  // 21.30 UTC, Türkiye'de ertesi gündür.
  expect(byDay(upcomingOf(leagues)).map(({ day, items }) => [day, items[0].league.sport])).toEqual([
    ['2027-01-02', 'volleyball'],
    ['2027-01-03', 'football'],
  ])
  expect(pickLeagues(leagues, { hiddenLeagues: ['a'], teams: 'all' }).map(({ id }) => id)).toEqual(['b'])
})

it('skoru geciken maçı ayırt eder', () => {
  const now = Date.parse('2027-01-02T13:00:00Z')
  expect(isAwaitingScore(game('1', '2027-01-02T10:00:00Z'), now)).toBe(true)
  expect(isAwaitingScore(game('1', '2027-01-02T12:00:00Z'), now)).toBe(false)
  expect(isAwaitingScore({ ...game('1', '2027-01-02T10:00:00Z'), status: 'live' }, now)).toBe(false)
})
