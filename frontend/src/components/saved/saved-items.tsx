import { ItemView } from '@/components/items/item-view'
import { EmptyState } from '@/components/shared/states'
import { useSettings } from '@/hooks/use-settings'
import { defaultDisplay, type Display } from '@/utils/display'
import { formatRelative } from '@/utils/format'

const KIND_LABELS = { news: 'Haber', game: 'Oyun', deal: 'İndirim', giveaway: 'Ücretsiz oyun' }

type SavedItemsProps = { limit?: number; display?: Pick<Display, 'view' | 'images' | 'shape'> }

export function SavedItems({ limit, display = defaultDisplay('saved') }: SavedItemsProps) {
  const { saved } = useSettings().settings
  if (saved.length === 0) {
    return (
      <EmptyState>
        Henüz bir şey kaydetmediniz. Haberlerin ve oyunların yanındaki yer imi simgesine basın.
      </EmptyState>
    )
  }
  return (
    <ItemView
      display={display}
      items={saved.slice(0, limit).map((item) => ({
        ...item,
        id: item.url,
        save: item,
        meta: (
          <p>
            {KIND_LABELS[item.kind]} · {item.source} · {formatRelative(item.saved_at)} kaydedildi
          </p>
        ),
      }))}
    />
  )
}
