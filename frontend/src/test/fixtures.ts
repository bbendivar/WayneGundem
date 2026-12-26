import type { GamePrice, Giveaway, NewsItem, SourceStatus } from '@/types/api'

export const okSource: SourceStatus = {
  id: 'kaynak-a',
  name: 'Kaynak A',
  url: 'https://a.example',
  status: 'ok',
  fetched_at: '2026-12-26T09:00:00Z',
  stale: false,
  message: null,
}
export const failedSource: SourceStatus = {
  ...okSource,
  id: 'kaynak-b',
  name: 'Kaynak B',
  status: 'error',
  fetched_at: null,
  message: 'zaman aşımı',
}
export const staleSource: SourceStatus = {
  ...okSource,
  id: 'kaynak-c',
  name: 'Kaynak C',
  status: 'stale',
  stale: true,
}

const source = { id: okSource.id, name: okSource.name, url: okSource.url }

export const newsItem: NewsItem = {
  id: 'n1',
  title: 'Deneme haberi',
  summary: null,
  url: 'https://a.example/haber',
  image_url: null,
  category: 'turkey',
  topics: [],
  language: 'tr',
  related: [],
  published_at: '2026-12-26T08:00:00Z',
  source,
}
export const giveaway: Giveaway = {
  id: 'g1',
  title: 'Deneme oyunu',
  url: 'https://gp.example/open/1',
  image_url: null,
  platform: 'PC',
  description: null,
  original_price_text: null,
  starts_at: null,
  ends_at: null,
  status: 'active',
  source: { id: 'gamerpower', name: 'GamerPower', url: 'https://gp.example/deneme' },
}
export const gamePrice: GamePrice = {
  id: 'p1',
  title: 'Deneme oyunu',
  url: 'https://store.example/1',
  image_url: null,
  store: 'Mağaza',
  price: { currency: 'USD', current: 9.99, original: 19.99, discount_percent: 50 },
  all_time_low: { currency: 'USD', amount: 4.99, date: '2025-11-28' },
  source,
}

export const newsList = (items: NewsItem[], total = items.length) => ({
  items,
  total,
  available_sources: [source],
})
export const emptySearch = {
  query: 'zelda',
  news: [],
  games: [],
  prices: [],
  deals: [],
  giveaways: [],
  calendar: [],
}
export const economy = {
  rates: [
    { code: 'USD', name: 'ABD doları', unit: 1, buying: 51.4565, selling: 51.5492, change_percent: 0.08 },
    { code: 'EUR', name: 'Euro', unit: 1, buying: 55.073, selling: 55.1722, change_percent: null },
  ],
  rates_date: '2026-12-25',
  previous_date: '2026-12-24',
  metals: [
    {
      id: 'XAU',
      name: 'Gram altın',
      usd_per_ounce: 3636.98,
      try_per_gram: 6027.75,
      updated_at: '2026-12-26T12:00:00Z',
    },
  ],
}
const team = (name: string) => ({ name, badge_url: null })
export const match = {
  id: 'm1',
  url: 'https://sport.example/m1',
  round: 17,
  starts_at: '2099-01-15T17:00:00Z',
  status: 'scheduled',
  home: team('Gaziantep'),
  away: team('Galatasaray'),
  home_score: null,
  away_score: null,
  venue: null,
}
export const sports = {
  pending: false,
  leagues: [
    {
      id: '4339',
      name: 'Süper Lig',
      sport: 'football',
      table: null,
      broadcasters: ['beIN SPORTS'],
      upcoming: [match],
      results: [
        {
          ...match,
          id: 'm0',
          starts_at: '2026-12-21T17:00:00Z',
          status: 'finished',
          home: team('Trabzonspor'),
          away: team('Kocaelispor'),
          home_score: 0,
          away_score: 1,
        },
      ],
    },
    { id: '4328', name: 'Premier League', sport: 'football', broadcasters: [], upcoming: [], results: [], table: null },
  ],
}
export const emptyDashboard = {
  top_stories: [],
  latest: [],
  sections: [],
  giveaways: [],
  deals: [],
  upcoming_events: [],
  trending: [],
}

export const ok = (data: unknown, sources: SourceStatus[] = [okSource]) =>
  Response.json({ data, meta: { generated_at: '2026-12-26T09:00:00Z', sources }, error: null })

export const fail = (
  status: number,
  code: string,
  message: string,
  sources: SourceStatus[] = [],
) =>
  Response.json(
    {
      data: null,
      meta: { generated_at: '2026-12-26T09:00:00Z', sources },
      error: { code, message },
    },
    { status },
  )
