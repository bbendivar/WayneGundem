import { Play } from 'lucide-react'
import { ItemView } from '@/components/items/item-view'
import { ExternalLink } from '@/components/shared/external-link'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import { useScreen } from '@/hooks/queries'
import type { Episode, Movie, Screen } from '@/types/api'
import type { Display } from '@/utils/display'
import { formatClock, formatDay } from '@/utils/format'

type ItemsProps<T> = { items: T[]; display: Pick<Display, 'view' | 'images' | 'shape'> }

const SHOW_MS = 3 * 60 * 60_000
/** Başlayalı üç saati geçen bölüm listeden düşer. */
export const upcomingEpisodes = (episodes: Episode[], now = Date.now()) =>
  episodes.filter(({ airs_at }) => Date.parse(airs_at) > now - SHOW_MS)

/** Kaynak, adı girilmemiş bölümü "Episode 31" diye verir. */
const episodeTitle = ({ title }: Episode) => title?.replace(/^Episode (\d+)$/, '$1. Bölüm')

/** Yalnızca resmî kanal ya da fragman bilindiğinde görünür. */
function YouTubeLink({ url, label, title }: { url: string | null; label: string; title: string }) {
  if (!url) return null
  return (
    <ExternalLink
      href={url}
      aria-label={`${title}: ${label}`}
      className="relative z-10 mt-1 inline-flex min-h-6 items-center gap-1 font-semibold text-foreground hover:text-primary"
    >
      <Play aria-hidden="true" className="size-3.5 fill-red-600 text-red-600" />
      {label}
    </ExternalLink>
  )
}

export function EpisodeItems({ items, display }: ItemsProps<Episode>) {
  return (
    <ItemView
      display={display}
      items={items.map((episode) => ({
        ...episode,
        title: episode.show,
        meta: (
          <>
            <p className="font-semibold text-foreground">
              <time dateTime={episode.airs_at}>{formatClock(episode.airs_at)}</time>
              {episode.channel && ` · ${episode.channel}`}
            </p>
            <p>{episodeTitle(episode)}</p>
            <YouTubeLink url={episode.youtube_url} label="YouTube kanalı" title={episode.show} />
          </>
        ),
      }))}
    />
  )
}

export function MovieItems({ items, display }: ItemsProps<Movie>) {
  return (
    <ItemView
      display={display}
      items={items.map((movie) => ({
        ...movie,
        meta: (
          <>
            {movie.release_date && <p>{formatDay(movie.release_date)}</p>}
            {movie.note && <p>{movie.note}</p>}
            <YouTubeLink url={movie.youtube_url} label="Resmî fragman" title={movie.title} />
          </>
        ),
      }))}
    />
  )
}

/** Vizyon listesi yalnızca TMDB anahtarı varken gelir; yoksa dijital mağaza gösterilir. */
export const moviesOf = ({ cinema, digital }: Screen) =>
  cinema && cinema.length > 0
    ? { label: 'Türkiye’de vizyondakiler', source: 'tmdb', items: cinema }
    : { label: 'Apple TV mağazasında çok satanlar', source: 'itunes', items: digital }

export function SeriesWidget({ display }: { display: Display }) {
  return (
    <QueryState query={useScreen()} skeleton={<GridSkeleton />}>
      {({ data, sources }) => {
        const own = sources.filter(({ id }) => id === 'tvmaze')
        const items = upcomingEpisodes(data.episodes).slice(0, display.count)
        return (
          <>
            {items.length === 0 ? (
              <EmptyState sources={own}>Bu hafta için dizi bilgisi yok.</EmptyState>
            ) : (
              <EpisodeItems items={items} display={display} />
            )}
            <SourceFooter sources={own} />
          </>
        )
      }}
    </QueryState>
  )
}

export function MoviesWidget({ display }: { display: Display }) {
  return (
    <QueryState query={useScreen()} skeleton={<GridSkeleton />}>
      {({ data, sources }) => {
        const { label, source, items } = moviesOf(data)
        const own = sources.filter(({ id }) => id === source)
        return (
          <>
            {items.length === 0 ? (
              <EmptyState sources={own}>Film listesi şu anda boş.</EmptyState>
            ) : (
              <>
                <p className="mb-2 text-xs font-semibold text-muted-foreground">{label}</p>
                <MovieItems items={items.slice(0, display.count)} display={display} />
              </>
            )}
            <SourceFooter sources={own} />
          </>
        )
      }}
    </QueryState>
  )
}
