import { ItemView } from '@/components/items/item-view'
import { EmptyState, GridSkeleton } from '@/components/shared/states'
import { useFeeds } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { Display } from '@/utils/display'
import { formatRelative } from '@/utils/format'
import { ChannelEditor } from './channel-editor'

type VideosProps = { display: Pick<Display, 'view' | 'images' | 'shape' | 'count'> }

/** Takip edilen kanalların videoları, yeniden eskiye. */
export function Videos({ display }: VideosProps) {
  const { channels } = useSettings().settings
  const queries = useFeeds(channels.map(({ url }) => url))
  if (channels.length === 0) return <ChannelEditor />

  const videos = queries
    .flatMap(({ data }, index) =>
      (data?.data.items ?? []).map((item) => ({ ...item, channel: channels[index].title })),
    )
    .sort((a, b) => Date.parse(b.published_at ?? '') - Date.parse(a.published_at ?? ''))
    .slice(0, display.count)
  const failed = channels.filter((_, index) => queries[index].isError)
  if (videos.length === 0 && queries.some(({ isPending }) => isPending)) return <GridSkeleton />
  return (
    <>
      {videos.length === 0 && failed.length === 0 && <EmptyState>Bu kanallarda video yok.</EmptyState>}
      {videos.length > 0 && (
        <ItemView
          display={display}
          items={videos.map((video) => ({
            ...video,
            meta: (
              <p>
                <span className="font-medium">{video.channel}</span>
                {video.published_at && ` · ${formatRelative(video.published_at)}`}
              </p>
            ),
          }))}
        />
      )}
      {failed.length > 0 && (
        <p className="mt-2 text-xs text-destructive">
          Ulaşılamayan kanal: {failed.map(({ title }) => title).join(', ')}
        </p>
      )}
    </>
  )
}
