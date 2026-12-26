import { ItemView } from '@/components/items/item-view'
import type { NewsItem } from '@/types/api'
import { defaultDisplay, type Display } from '@/utils/display'
import { CATEGORY_LABELS } from '@/utils/labels'
import { CATEGORY_TONES, toneStyle } from '@/utils/tones'
import { NewsMeta } from './news-meta'
import { RelatedNews } from './related-news'

/** Kullanıcının eklediği akışlarda kategori bilinmez; kaynak adı da bölümün başlığındadır. */
export type NewsRow = Pick<NewsItem, 'id' | 'title' | 'url' | 'image_url' | 'published_at'> & {
  language: string | null
  category?: NewsItem['category']
  source?: NewsItem['source']
  related?: NewsItem['related']
  /** Eklenen akışın adı; kaydedilince kaynak olarak yazılır. */
  feed?: string
}

type NewsRowsProps = {
  items: NewsRow[]
  withCategory?: boolean
  display?: Pick<Display, 'view' | 'images' | 'shape'>
}

/** Haberler; varsayılan görünüm küçük görselli satırlardır. */
export function NewsRows({ items, withCategory = false, display = defaultDisplay('') }: NewsRowsProps) {
  return (
    <ItemView
      display={display}
      items={items.map((item) => ({
        ...item,
        save: { ...item, kind: 'news', source: item.source?.name ?? item.feed ?? '' },
        meta: (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {withCategory && item.category && (
              <span
                style={toneStyle(CATEGORY_TONES[item.category])}
                className="tone-soft rounded-full px-2 py-px text-[0.6875rem] font-semibold"
              >
                {CATEGORY_LABELS[item.category]}
              </span>
            )}
            <NewsMeta item={item} />
            <RelatedNews items={item.related} />
          </div>
        ),
      }))}
    />
  )
}
