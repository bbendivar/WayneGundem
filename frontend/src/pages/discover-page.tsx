import { Bot, MessagesSquare, Shuffle, Ticket } from 'lucide-react'
import { useState } from 'react'
import { ItemView, type Item } from '@/components/items/item-view'
import { PageHeader } from '@/components/shared/page-header'
import { SourceProblems } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { useAi, useDashboard, useGames, useHappenings, useSocial } from '@/hooks/queries'
import { mix } from '@/utils/discover'
import { formatRelative, formatShortDay } from '@/utils/format'
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/utils/labels'
import { failedOf } from '@/utils/sources'
import { CATEGORY_TONES, toneStyle, type Tone } from '@/utils/tones'

const COUNT = 18

function meta(label: string, tone: Tone, detail: string | null) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span style={toneStyle(tone)} className="tone-soft rounded-full px-2 py-px text-[0.6875rem] font-semibold">
        {label}
      </span>
      {detail}
    </div>
  )
}

/** Sitedeki bütün kaynaklardan karışık bir seçki. */
export function DiscoverPage() {
  const [seed, setSeed] = useState(() => Date.now())
  const dashboard = useDashboard()
  const social = useSocial()
  const games = useGames()
  const ai = useAi()
  const happenings = useHappenings()
  const queries = [dashboard, social, games, ai, happenings]

  const groups: Item[][] = [
    ...(dashboard.data?.data.sections ?? []).map(({ category, items }) =>
      items.map((item) => ({
        ...item,
        cover: { icon: CATEGORY_ICONS[category], tone: CATEGORY_TONES[category] },
        save: { ...item, kind: 'news' as const, source: item.source.name },
        meta: meta(
          CATEGORY_LABELS[category],
          CATEGORY_TONES[category],
          [item.source.name, item.published_at && formatRelative(item.published_at)].filter(Boolean).join(' · '),
        ),
      })),
    ),
    (dashboard.data?.data.giveaways ?? []).map((item) => ({
      ...item,
      save: { ...item, kind: 'giveaway' as const, source: item.platform },
      meta: meta('Ücretsiz oyun', 'pink', `${item.platform} · ${item.source.name}`),
    })),
    ...(social.data?.data.platforms ?? []).map(({ id, name, items }) =>
      items.map((item) => ({
        ...item,
        id: `${id}:${item.id}`,
        cover: { icon: MessagesSquare, tone: 'blue' as const },
        meta: meta(id === 'google_trends' ? 'Çok aranan' : 'Sosyal medya', 'blue', name),
      })),
    ),
    (games.data?.data.new_releases ?? []).map((item) => ({
      ...item,
      save: { ...item, kind: 'game' as const, source: item.store },
      meta: meta('Yeni oyun', 'orange', item.store),
    })),
    (ai.data?.data.new_models ?? []).map((item) => ({
      id: item.id,
      title: item.name,
      url: item.url,
      image_url: null,
      cover: { icon: Bot, tone: 'violet' as const },
      meta: meta('Yeni yapay zekâ modeli', 'violet', item.organization),
    })),
    (happenings.data?.data.items ?? []).map((item) => ({
      ...item,
      cover: { icon: Ticket, tone: 'teal' as const },
      meta: meta('Etkinlik', 'teal', `${formatShortDay(item.starts_on)} · ${item.city ?? 'Çevrim içi'}`),
    })),
  ]
  const isLoading = queries.some((query) => query.isLoading)
  const items = mix(groups, COUNT, seed)
  const failed = queries.flatMap(({ data }) => failedOf(data?.sources ?? []))
  const unique = [...new Map(failed.map((source) => [source.id, source])).values()]

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <PageHeader title="Keşfet">Haber, oyun, arama ve etkinliklerden karışık bir seçki.</PageHeader>
        <Button className="mb-4 rounded-full" disabled={isLoading} onClick={() => setSeed(Date.now())}>
          <Shuffle />
          Karıştır
        </Button>
      </div>
      <div className="glass @container rounded-[1.75rem] p-4 sm:p-5">
        {isLoading ? (
          <GridSkeleton />
        ) : items.length === 0 ? (
          <EmptyState sources={failed}>Şu anda gösterecek bir şey yok.</EmptyState>
        ) : (
          <ItemView items={items} display={{ view: 'cards', images: true, shape: 'wide' }} />
        )}
        <div className="mt-3">
          <SourceProblems sources={unique} />
        </div>
      </div>
    </>
  )
}
