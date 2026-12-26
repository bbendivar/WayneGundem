import { z } from 'zod'

const dateTime = z.iso.datetime({ offset: true })
const date = z.iso.date()

export const categorySchema = z.enum([
  'turkey',
  'world',
  'economy',
  'sports',
  'science',
  'technology',
  'health',
  'culture',
  'gaming',
])
export const topicSchema = z.enum(['ai', 'software', 'hardware', 'security'])
export const kindSchema = z.enum([
  'public_holiday',
  'national',
  'religious',
  'world',
  'game_release',
])
export const searchTypeSchema = z.enum(['news', 'games', 'deals', 'giveaways', 'calendar'])

export const sourceStatusSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  status: z.enum(['ok', 'stale', 'error']),
  fetched_at: dateTime.nullable(),
  stale: z.boolean(),
  message: z.string().nullable(),
})

export const envelopeSchema = z.object({
  data: z.unknown(),
  meta: z.object({ generated_at: dateTime, sources: z.array(sourceStatusSchema) }),
  error: z.object({ code: z.string(), message: z.string() }).nullable(),
})

export const sourceRefSchema = z.object({ id: z.string(), name: z.string(), url: z.string() })

const priceSchema = z.object({
  currency: z.string(),
  current: z.number(),
  original: z.number().nullable(),
  discount_percent: z.number(),
})

export const newsItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  url: z.string(),
  image_url: z.string().nullable(),
  category: categorySchema,
  topics: z.array(topicSchema),
  language: z.enum(['tr', 'en']),
  published_at: dateTime.nullable(),
  source: sourceRefSchema,
  /** Aynı olayı anlatan öteki yayıncılar. */
  related: z.array(z.object({ title: z.string(), url: z.string(), source: sourceRefSchema })),
})

const storeItem = {
  id: z.string(),
  title: z.string(),
  url: z.string(),
  image_url: z.string().nullable(),
  store: z.string(),
  source: sourceRefSchema,
}

export const gameSchema = z.object({
  ...storeItem,
  release_date: date.nullable(),
  release_date_text: z.string().nullable(),
  price: priceSchema.nullable(),
})

export const gameDealSchema = z.object({
  ...storeItem,
  price: priceSchema,
  ends_at: dateTime.nullable(),
})

export const gamePriceSchema = z.object({
  ...storeItem,
  price: priceSchema,
  all_time_low: z
    .object({ currency: z.string(), amount: z.number(), date: z.string().nullable() })
    .nullable(),
})

export const giveawaySchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  image_url: z.string().nullable(),
  platform: z.string(),
  description: z.string().nullable(),
  original_price_text: z.string().nullable(),
  starts_at: dateTime.nullable(),
  ends_at: dateTime.nullable(),
  status: z.enum(['active', 'upcoming']),
  source: sourceRefSchema,
})

export const calendarEventSchema = z.object({
  id: z.string(),
  date,
  end_date: date.nullable(),
  title: z.string(),
  kind: kindSchema,
  note: z.string().nullable(),
  url: z.string().nullable(),
  source: sourceRefSchema,
})

export const topicTrendSchema = z.object({
  term: z.string(),
  count: z.number(),
  source_count: z.number(),
  items: z.array(newsItemSchema),
})

export const dashboardSchema = z.object({
  latest: z.array(newsItemSchema),
  /** Son 24 saatte en çok yayıncının yazdığı olaylar. */
  top_stories: z.array(newsItemSchema),
  sections: z.array(z.object({ category: categorySchema, items: z.array(newsItemSchema) })),
  giveaways: z.array(giveawaySchema),
  deals: z.array(gameDealSchema),
  upcoming_events: z.array(calendarEventSchema),
  trending: z.array(topicTrendSchema),
})

export const newsListSchema = z.object({
  items: z.array(newsItemSchema),
  total: z.number(),
  available_sources: z.array(sourceRefSchema),
})

export const publishersSchema = z.object({
  publishers: z.array(
    z.object({
      source: sourceRefSchema,
      language: z.enum(['tr', 'en']),
      categories: z.array(categorySchema),
    }),
  ),
})

export const feedSchema = z.object({
  title: z.string(),
  url: z.string(),
  site_url: z.string(),
  language: z.string().nullable(),
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      url: z.string(),
      image_url: z.string().nullable(),
      published_at: dateTime.nullable(),
    }),
  ),
})

export const gamesSchema = z.object({
  news: z.array(newsItemSchema),
  new_releases: z.array(gameSchema),
  top_sellers: z.array(gameSchema),
})
export const giveawayListSchema = z.object({ items: z.array(giveawaySchema) })
export const gameListSchema = z.object({ items: z.array(gameSchema) })
export const dealListSchema = z.object({ items: z.array(gameDealSchema) })
export const gameSearchSchema = z.object({
  games: z.array(gameSchema),
  prices: z.array(gamePriceSchema),
})
export const calendarSchema = z.object({ items: z.array(calendarEventSchema) })

export const searchSchema = z.object({
  query: z.string(),
  news: z.array(newsItemSchema),
  games: z.array(gameSchema),
  prices: z.array(gamePriceSchema),
  deals: z.array(gameDealSchema),
  giveaways: z.array(giveawaySchema),
  calendar: z.array(calendarEventSchema),
})

export const providersSchema = z.object({
  providers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string(),
      source: sourceRefSchema,
      status: z.enum(['ok', 'stale', 'error', 'unknown']),
      last_success_at: dateTime.nullable(),
      last_attempt_at: dateTime.nullable(),
      last_error: z.string().nullable(),
      ttl_seconds: z.number(),
    }),
  ),
})

export const economySchema = z.object({
  rates: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
      unit: z.number(),
      buying: z.number(),
      selling: z.number(),
      change_percent: z.number().nullable(),
    }),
  ),
  rates_date: date.nullable(),
  previous_date: date.nullable(),
  metals: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      usd_per_ounce: z.number(),
      try_per_gram: z.number().nullable(),
      updated_at: dateTime,
    }),
  ),
})

const teamSchema = z.object({ name: z.string(), badge_url: z.string().nullable() })
export const matchSchema = z.object({
  id: z.string(),
  url: z.string(),
  round: z.number().nullable(),
  starts_at: dateTime,
  status: z.enum(['scheduled', 'live', 'finished', 'postponed', 'cancelled']),
  home: teamSchema,
  away: teamSchema,
  home_score: z.number().nullable(),
  away_score: z.number().nullable(),
  venue: z.string().nullable(),
})
const tableRowSchema = z.object({
  rank: z.number(),
  team: teamSchema,
  played: z.number(),
  won: z.number(),
  drawn: z.number(),
  lost: z.number(),
  goals_for: z.number(),
  goals_against: z.number(),
  points: z.number(),
})
export const sportSchema = z.enum(['football', 'basketball', 'volleyball'])
export const sportsSchema = z.object({
  pending: z.boolean(),
  leagues: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      sport: sportSchema,
      /** Ligin Türkiye'deki yayıncıları; tek tek maçların kanalı değildir. */
      broadcasters: z.array(z.string()),
      upcoming: z.array(matchSchema),
      results: z.array(matchSchema),
      table: z
        .object({
          /** `false`: yalnızca ilk beş sıra. */
          is_complete: z.boolean(),
          rows: z.array(tableRowSchema),
        })
        .nullable(),
    }),
  ),
})

const raceSchema = z.object({
  round: z.number(),
  name: z.string(),
  circuit: z.string(),
  city: z.string(),
  country: z.string(),
  url: z.string().nullable(),
  date,
  /** Saat açıklanmadıysa `null`. */
  starts_at: dateTime.nullable(),
  qualifying_at: dateTime.nullable(),
  sprint_at: dateTime.nullable(),
})
export const formula1Schema = z.object({
  season: z.number(),
  races: z.array(raceSchema),
  next_season: z.object({ season: z.number(), races: z.array(raceSchema) }).nullable(),
  last_race: z
    .object({
      name: z.string(),
      date,
      results: z.array(
        z.object({
          position: z.number(),
          driver: z.string(),
          team: z.string(),
          outcome: z.string(),
          points: z.number(),
        }),
      ),
    })
    .nullable(),
  drivers: z.array(
    z.object({
      position: z.number(),
      driver: z.string(),
      team: z.string().nullable(),
      points: z.number(),
      wins: z.number(),
    }),
  ),
  teams: z.array(
    z.object({ position: z.number(), team: z.string(), points: z.number(), wins: z.number() }),
  ),
})

const earthquakeSchema = z.object({
  id: z.string(),
  place: z.string(),
  magnitude: z.number(),
  depth_km: z.number(),
  latitude: z.number(),
  longitude: z.number(),
  occurred_at: dateTime,
})
export const earthquakesSchema = z.object({ items: z.array(earthquakeSchema) })

const episodeSchema = z.object({
  id: z.string(),
  show: z.string(),
  title: z.string().nullable(),
  season: z.number().nullable(),
  number: z.number().nullable(),
  airs_at: dateTime,
  channel: z.string().nullable(),
  url: z.string(),
  image_url: z.string().nullable(),
  /** Dizinin kendi resmî kanalı. */
  youtube_url: z.string().nullable(),
})
const movieSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  image_url: z.string().nullable(),
  release_date: date.nullable(),
  note: z.string().nullable(),
  /** Resmî fragman. */
  youtube_url: z.string().nullable(),
})
export const screenSchema = z.object({
  episodes: z.array(episodeSchema),
  digital: z.array(movieSchema),
  /** TMDB anahtarı yoksa `null`. */
  cinema: z.array(movieSchema).nullable(),
})

export const summarySchema = z.object({
  configured: z.boolean(),
  model: z.string(),
  daily_limit: z.number(),
  remaining_today: z.number(),
  summary: z
    .object({ lines: z.array(z.string()), created_at: dateTime, news_count: z.number() })
    .nullable(),
})
export const networkSchema = z.object({ phone_url: z.string().nullable() })

export const historySchema = z.object({ items: z.array(z.object({ date, value: z.number() })) })
export const priceListSchema = z.object({ items: z.array(gamePriceSchema) })

export const placesSchema = z.object({
  items: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      region: z.string(),
      latitude: z.number(),
      longitude: z.number(),
    }),
  ),
})
export const weatherSchema = z.object({
  temperature: z.number(),
  feels_like: z.number(),
  humidity: z.number(),
  wind_kmh: z.number(),
  code: z.number(),
  is_day: z.boolean(),
  days: z.array(
    z.object({
      date,
      code: z.number(),
      min: z.number(),
      max: z.number(),
      rain_percent: z.number().nullable(),
    }),
  ),
})

export const happeningsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      kind: z.enum(['technology', 'culture']),
      starts_on: date,
      ends_on: date,
      city: z.string().nullable(),
      venue: z.string().nullable(),
      online: z.boolean(),
      is_free: z.boolean().nullable(),
      url: z.string(),
      image_url: z.string().nullable(),
      source: sourceRefSchema,
    }),
  ),
})

export const socialTrendSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  url: z.string(),
  image_url: z.string().nullable(),
  volume_text: z.string().nullable(),
  started_at: dateTime.nullable(),
  language: z.enum(['tr', 'en']),
  articles: z.array(
    z.object({ title: z.string(), url: z.string(), publisher: z.string().nullable() }),
  ),
  source: sourceRefSchema,
})

export const socialSchema = z.object({
  platforms: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      region: z.string(),
      configured: z.boolean(),
      items: z.array(socialTrendSchema),
    }),
  ),
})

export const leaderboardSchema = z.object({
  id: z.string(),
  label: z.string(),
  published: date,
  entries: z.array(
    z.object({
      rank: z.number(),
      model: z.string(),
      organization: z.string().nullable(),
      open_license: z.boolean(),
      rating: z.number(),
      margin: z.number(),
      votes: z.number().nullable(),
    }),
  ),
})

export const aiModelSchema = z.object({
  id: z.string(),
  name: z.string(),
  organization: z.string(),
  url: z.string(),
  released_at: dateTime,
  description: z.string().nullable(),
  context_length: z.number().nullable(),
  input_price: z.number().nullable(),
  output_price: z.number().nullable(),
  open_weight: z.boolean(),
  input_modalities: z.array(z.string()),
  output_modalities: z.array(z.string()),
  intelligence_index: z.number().nullable(),
  source: sourceRefSchema,
})

export const openModelSchema = z.object({
  id: z.string(),
  name: z.string(),
  author: z.string(),
  url: z.string(),
  image_url: z.string(),
  created_at: dateTime.nullable(),
  downloads: z.number(),
  likes: z.number(),
  task: z.string().nullable(),
  source: sourceRefSchema,
})

export const aiSchema = z.object({
  leaderboards: z.array(leaderboardSchema),
  new_models: z.array(aiModelSchema),
  open_models: z.array(openModelSchema),
  news: z.array(newsItemSchema),
})

export type SocialTrend = z.infer<typeof socialTrendSchema>
export type SocialPlatform = z.infer<typeof socialSchema>['platforms'][number]
export type Leaderboard = z.infer<typeof leaderboardSchema>
export type Ai = z.infer<typeof aiSchema>
export type AiModel = z.infer<typeof aiModelSchema>
export type OpenModel = z.infer<typeof openModelSchema>
export type Category = z.infer<typeof categorySchema>
export type Topic = z.infer<typeof topicSchema>
export type Kind = z.infer<typeof kindSchema>
export type SearchType = z.infer<typeof searchTypeSchema>
export type SourceStatus = z.infer<typeof sourceStatusSchema>
export type SourceRef = z.infer<typeof sourceRefSchema>
export type Price = z.infer<typeof priceSchema>
export type NewsItem = z.infer<typeof newsItemSchema>
export type Game = z.infer<typeof gameSchema>
export type GameDeal = z.infer<typeof gameDealSchema>
export type GamePrice = z.infer<typeof gamePriceSchema>
export type Giveaway = z.infer<typeof giveawaySchema>
export type CalendarEvent = z.infer<typeof calendarEventSchema>
export type TopicTrend = z.infer<typeof topicTrendSchema>
export type Economy = z.infer<typeof economySchema>
export type Publisher = z.infer<typeof publishersSchema>['publishers'][number]
export type Weather = z.infer<typeof weatherSchema>
export type Happening = z.infer<typeof happeningsSchema>['items'][number]
export type PricePoint = z.infer<typeof historySchema>['items'][number]
export type Sports = z.infer<typeof sportsSchema>
export type Sport = z.infer<typeof sportSchema>
export type League = Sports['leagues'][number]
export type Match = z.infer<typeof matchSchema>
export type Dashboard = z.infer<typeof dashboardSchema>
export type SearchResults = z.infer<typeof searchSchema>
export type Provider = z.infer<typeof providersSchema>['providers'][number]
export type TableRow = NonNullable<League['table']>['rows'][number]
export type Formula1 = z.infer<typeof formula1Schema>
export type Race = z.infer<typeof raceSchema>
export type Earthquake = z.infer<typeof earthquakeSchema>
export type Screen = z.infer<typeof screenSchema>
export type Episode = z.infer<typeof episodeSchema>
export type Movie = z.infer<typeof movieSchema>
