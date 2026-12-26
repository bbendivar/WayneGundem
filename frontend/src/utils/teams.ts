import type { Match } from '@/types/api'

/** Süper Lig, Basketbol Süper Ligi, Efeler Ligi */
const TURKISH_LEAGUES = ['4339', '4475', '4543']
/** Türkiye ligleri dışında da oynayan kulüpler; basketbol adları ek taşır ("… Basketbol"). */
const CLUBS = [
  'galatasaray',
  'fenerbahce',
  'besiktas',
  'trabzonspor',
  'istanbul basaksehir',
  'samsunspor',
  'goztepe',
  'anadolu efes',
  'bahcesehir',
  'turk telekom',
]

/** Kaynak aynı kulübü hem "Beşiktaş" hem "Besiktas" yazabiliyor. */
const plain = (name: string) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').toLowerCase()

function isTurkish(name: string) {
  const team = plain(name)
  return CLUBS.some((club) => team === club || team.startsWith(`${club} `))
}

/** "Fenerbahçe" seçimi "Fenerbahçe Basketbol" maçlarını da kapsar. */
export function isSameClub(name: string, club: string) {
  const [team, base] = [plain(name), plain(club)]
  return team === base || team.startsWith(`${base} `)
}

export type TeamFilter = 'all' | 'turkish' | 'foreign'

/** `foreign`, Türk takımı olmayan maçlardır; iki seçim aynı maçı göstermez. */
export function matchesTeams(filter: TeamFilter, leagueId: string, { home, away }: Match) {
  if (filter === 'all') return true
  const hasTurkish = TURKISH_LEAGUES.includes(leagueId) || isTurkish(home.name) || isTurkish(away.name)
  return hasTurkish === (filter === 'turkish')
}
