import {
  happeningsSchema,
  historySchema,
  placesSchema,
  priceListSchema,
  weatherSchema,
  aiSchema,
  calendarSchema,
  dashboardSchema,
  dealListSchema,
  economySchema,
  feedSchema,
  gameListSchema,
  gameSearchSchema,
  gamesSchema,
  giveawayListSchema,
  newsListSchema,
  providersSchema,
  publishersSchema,
  searchSchema,
  socialSchema,
  sportsSchema,
  type Category,
  type Kind,
  type Topic,
} from '@/types/api'
import { apiGet } from './client'

export const NEWS_PAGE_SIZE = 30

/** `exclude`: kapatılan yayıncılar, `mute`: haberleri gizlenen kelimeler; ikisi de virgüllü. */
export type HiddenFilters = { exclude?: string; mute?: string }

export type NewsFilters = HiddenFilters & {
  /** Virgüllü kelimeler; en az biri geçen haberler gelir. */
  any?: string
  category?: Category
  topic?: Topic
  source?: string
  from?: string
  to?: string
}

export type SearchFilters = {
  q: string
  type?: string
  category?: Category
  source?: string
  exclude?: string
  from?: string
  to?: string
}

export const getDashboard = (hidden: HiddenFilters, signal?: AbortSignal) =>
  apiGet('/dashboard', dashboardSchema, hidden, signal)

export const getNewsSources = (signal?: AbortSignal) =>
  apiGet('/news/sources', publishersSchema, {}, signal)

export const getNews = (
  path: '/news' | '/technology',
  filters: NewsFilters,
  offset: number,
  signal?: AbortSignal,
) => apiGet(path, newsListSchema, { ...filters, limit: NEWS_PAGE_SIZE, offset }, signal)

export const getFeed = (url: string, mute?: string, signal?: AbortSignal) =>
  apiGet('/feed', feedSchema, { url, mute }, signal)

export const getGames = (hidden: HiddenFilters, signal?: AbortSignal) =>
  apiGet('/games', gamesSchema, hidden, signal)

export const getFreeGames = (signal?: AbortSignal) =>
  apiGet('/games/free', giveawayListSchema, {}, signal)

export const getUpcomingGames = (signal?: AbortSignal) =>
  apiGet('/games/upcoming', gameListSchema, {}, signal)

export const getDeals = (signal?: AbortSignal) =>
  apiGet('/games/deals', dealListSchema, {}, signal)

export const searchGames = (q: string, signal?: AbortSignal) =>
  apiGet('/games/search', gameSearchSchema, { q }, signal)

export const getCalendar = (kind: Kind | undefined, signal?: AbortSignal) =>
  apiGet('/calendar', calendarSchema, { kind }, signal)

export const search = (filters: SearchFilters, signal?: AbortSignal) =>
  apiGet('/search', searchSchema, filters, signal)

export const getSocial = (signal?: AbortSignal) => apiGet('/social', socialSchema, {}, signal)

export const getAi = (hidden: HiddenFilters, signal?: AbortSignal) =>
  apiGet('/ai', aiSchema, hidden, signal)

export const getEconomy = (signal?: AbortSignal) => apiGet('/economy', economySchema, {}, signal)

export const getSports = (signal?: AbortSignal) => apiGet('/sports', sportsSchema, {}, signal)

export const getProviders = (signal?: AbortSignal) =>
  apiGet('/providers/status', providersSchema, {}, signal)

export const getHistory = (code: string, days: number, signal?: AbortSignal) =>
  apiGet('/economy/history', historySchema, { code, days }, signal)

export const getGamePrices = (ids: string[], signal?: AbortSignal) =>
  apiGet('/games/prices', priceListSchema, { ids: ids.join(',') }, signal)

export const getWeather = (lat: number, lon: number, signal?: AbortSignal) =>
  apiGet('/weather', weatherSchema, { lat, lon }, signal)

export const findPlaces = (q: string, signal?: AbortSignal) =>
  apiGet('/weather/places', placesSchema, { q }, signal)

export const getHappenings = (signal?: AbortSignal) =>
  apiGet('/events', happeningsSchema, {}, signal)
