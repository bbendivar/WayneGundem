import { keepPreviousData, useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/services/api'
import type { HiddenFilters, NewsFilters, SearchFilters } from '@/services/api'
import type { Category, Kind } from '@/types/api'
import { useSettings } from './use-settings'

/** Kapatılan yayıncılar ve gizlenen kelimeler. */
/** Kapatılan kategoriler yalnızca karışık listelerden kalkar; kendi sayfası istenince yine görünür. */
function useHidden({ isMixed = true } = {}): HiddenFilters {
  const { hiddenSources, hiddenCategories, muted } = useSettings().settings
  const join = (values: string[]) => [...values].sort().join(',') || undefined
  return { exclude: join([...hiddenSources, ...(isMixed ? hiddenCategories.map((id) => `${id}:*`) : [])]), mute: join(muted) }
}

const useGrouping = () => (useSettings().settings.groupNews ? 'true' : undefined)

export function useDashboard() {
  const filters = { ...useHidden(), group: useGrouping() }
  return useQuery({
    queryKey: ['dashboard', filters],
    queryFn: ({ signal }) => api.getDashboard(filters, signal),
    // Kaynak açılıp kapatılırken sayfa boşalmasın.
    placeholderData: keepPreviousData,
  })
}

export function useNews(path: '/news' | '/technology', requested: NewsFilters) {
  const { exclude, mute } = useHidden({ isMixed: path === '/news' && !requested.category })
  // Belli bir kaynak istendiyse o kaynak kapalı olsa da gösterilir.
  const group = useGrouping()
  const filters = { ...requested, mute, group, exclude: requested.source ? undefined : exclude }
  return useInfiniteQuery({
    queryKey: ['news', path, filters],
    queryFn: ({ pageParam, signal }) => api.getNews(path, filters, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, _pages, offset) => {
      const next = offset + last.data.items.length
      return last.data.items.length > 0 && next < last.data.total ? next : undefined
    },
  })
}

/** Yayıncının en yeni haberleri. */
export function useSourceNews(source: string) {
  const { mute } = useHidden()
  return useQuery({
    queryKey: ['news', 'source', source, mute],
    queryFn: ({ signal }) => api.getNews('/news', { source, mute }, 0, signal),
  })
}

/** Kelimelerden en az biri geçen en yeni haberler. */
export function useWordNews(words: string[], category?: Category) {
  const hidden = useHidden({ isMixed: !category })
  const any = words.join(',')
  const group = useGrouping()
  return useQuery({
    queryKey: ['news', 'words', any, category, hidden, group],
    queryFn: ({ signal }) => api.getNews('/news', { any, category, group, ...hidden }, 0, signal),
    enabled: words.length > 0,
    placeholderData: keepPreviousData,
  })
}

/** Açılıp kapatılabilen yerleşik yayıncılar. */
export const useNewsSources = () =>
  useQuery({
    queryKey: ['news', 'sources'],
    queryFn: ({ signal }) => api.getNewsSources(signal),
  })

export const feedKey = (url: string, mute?: string) => ['feed', url, mute]
function feedQuery(url: string, mute: string | undefined) {
  return {
    queryKey: feedKey(url, mute),
    queryFn: ({ signal }: { signal: AbortSignal }) => api.getFeed(url, mute, signal),
  }
}
export function useFeed(url: string) {
  const { mute } = useHidden()
  return useQuery(feedQuery(url, mute))
}
export function useFeeds(urls: string[]) {
  const { mute } = useHidden()
  return useQueries({ queries: urls.map((url) => feedQuery(url, mute)) })
}

export function useGames() {
  const hidden = useHidden({ isMixed: false })
  return useQuery({
    queryKey: ['games', 'overview', hidden],
    queryFn: ({ signal }) => api.getGames(hidden, signal),
  })
}

/** Bildirimler için sayfa arka plandayken de yenilenen sorgular. */
export type Polling = { enabled?: boolean; pollMs?: number }
const polling = ({ enabled = true, pollMs }: Polling) => ({
  enabled,
  refetchInterval: pollMs ?? (false as const),
  refetchIntervalInBackground: pollMs !== undefined,
})

export const useFreeGames = (options: Polling = {}) =>
  useQuery({
    queryKey: ['games', 'free'],
    queryFn: ({ signal }) => api.getFreeGames(signal),
    ...polling(options),
  })

export const useUpcomingGames = () =>
  useQuery({
    queryKey: ['games', 'upcoming'],
    queryFn: ({ signal }) => api.getUpcomingGames(signal),
  })

export const useDeals = () =>
  useQuery({ queryKey: ['games', 'deals'], queryFn: ({ signal }) => api.getDeals(signal) })

export const useGameSearch = (q: string, enabled: boolean) =>
  useQuery({
    queryKey: ['games', 'search', q],
    queryFn: ({ signal }) => api.searchGames(q, signal),
    enabled,
  })

export const useCalendar = (kind: Kind | undefined) =>
  useQuery({
    queryKey: ['calendar', kind],
    queryFn: ({ signal }) => api.getCalendar(kind, signal),
  })

export function useSearch(requested: SearchFilters, enabled: boolean) {
  const { exclude } = useHidden({ isMixed: !requested.category })
  // Bilerek aranan kelime, gizlenenler arasında olsa da bulunur.
  const filters = { ...requested, exclude: requested.source ? undefined : exclude }
  return useQuery({
    queryKey: ['search', filters],
    queryFn: ({ signal }) => api.search(filters, signal),
    enabled,
  })
}

export const useSocial = () =>
  useQuery({ queryKey: ['social'], queryFn: ({ signal }) => api.getSocial(signal) })

export function useAi() {
  const hidden = useHidden({ isMixed: false })
  return useQuery({ queryKey: ['ai', hidden], queryFn: ({ signal }) => api.getAi(hidden, signal) })
}

export const useEconomy = (options: Polling = {}) =>
  useQuery({
    queryKey: ['economy'],
    queryFn: ({ signal }) => api.getEconomy(signal),
    ...polling(options),
  })

export const useHistory = (code: string, days: number) =>
  useQuery({
    queryKey: ['economy', 'history', code, days],
    queryFn: ({ signal }) => api.getHistory(code, days, signal),
    staleTime: 60 * 60_000,
  })

export const useGamePrices = (ids: string[]) =>
  useQuery({
    queryKey: ['games', 'prices', [...ids].sort()],
    queryFn: ({ signal }) => api.getGamePrices(ids, signal),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  })

export const useWeather = (latitude: number, longitude: number) =>
  useQuery({
    queryKey: ['weather', latitude, longitude],
    queryFn: ({ signal }) => api.getWeather(latitude, longitude, signal),
  })

export const usePlaces = (q: string) =>
  useQuery({
    queryKey: ['weather', 'places', q],
    queryFn: ({ signal }) => api.findPlaces(q, signal),
    enabled: q.length >= 2,
  })

export const useHappenings = () =>
  useQuery({ queryKey: ['events'], queryFn: ({ signal }) => api.getHappenings(signal) })

export const useSports = ({ enabled = true, inBackground = false } = {}) =>
  useQuery({
    queryKey: ['sports'],
    queryFn: ({ signal }) => api.getSports(signal),
    enabled,
    refetchIntervalInBackground: inBackground,
    // Sunucu ligleri sırayla doldururken liste tamamlanana kadar sık, sonra skorlar için dakikada bir sorulur.
    refetchInterval: ({ state }) => (state.data?.data.pending ? 5_000 : 60_000),
  })

export const useProviders = () =>
  useQuery({
    queryKey: ['providers'],
    queryFn: ({ signal }) => api.getProviders(signal),
    staleTime: 30_000,
  })

export const useFormula1 = () =>
  useQuery({ queryKey: ['f1'], queryFn: ({ signal }) => api.getFormula1(signal) })

export const useEarthquakes = (options: Polling = {}) =>
  useQuery({
    queryKey: ['earthquakes'],
    queryFn: ({ signal }) => api.getEarthquakes(signal),
    ...polling(options),
  })

export const useScreen = () =>
  useQuery({ queryKey: ['screen'], queryFn: ({ signal }) => api.getScreen(signal) })

export const useNetwork = () =>
  useQuery({ queryKey: ['network'], queryFn: ({ signal }) => api.getNetwork(signal) })

const SUMMARY_KEY = ['summary']
export const useSummary = () =>
  useQuery({ queryKey: SUMMARY_KEY, queryFn: ({ signal }) => api.getSummary(signal) })

export function useWriteSummary() {
  const hidden = useHidden()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.writeSummary(hidden),
    onSuccess: (result) => queryClient.setQueryData(SUMMARY_KEY, result),
  })
}
