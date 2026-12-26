import { cn } from 'cn'
import { ExternalLink } from '@/components/shared/external-link'
import { SaveButton } from '@/components/saved/save-button'
import { RemoteImage } from '@/components/shared/remote-image'
import type { NewsItem } from '@/types/api'
import { CATEGORY_LABELS } from '@/utils/labels'
import { CATEGORY_TONES, toneStyle } from '@/utils/tones'
import { NewsMeta } from './news-meta'
import { RelatedNews } from './related-news'

// Bağlantı bütün kartı kaplar; ekran okuyucu yine de tek bağlantı duyar.
const COVER_LINK = 'after:absolute after:inset-0 after:content-[""]'

/** Görsel üstte, başlık altta. Görseli olmayan haber büyük yazılı bir karta dönüşür. */
export function NewsCard({ item }: { item: NewsItem }) {
  const hasImage = item.image_url !== null
  return (
    <li className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-secondary focus-within:ring-2 focus-within:ring-ring">
      {hasImage && (
        <div className="aspect-video overflow-hidden">
          <RemoteImage
            src={item.image_url}
            className="size-full rounded-none transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p style={toneStyle(CATEGORY_TONES[item.category])} className="tone text-xs font-semibold">{CATEGORY_LABELS[item.category]}</p>
        <h3
          className={cn(
            'leading-snug font-semibold break-words',
            hasImage ? 'line-clamp-3 text-[0.9375rem]' : 'text-xl tracking-tight text-balance',
          )}
        >
          <ExternalLink href={item.url} lang={item.language} className={COVER_LINK}>
            {item.title}
          </ExternalLink>
        </h3>
        {!hasImage && item.summary && (
          <p lang={item.language} className="line-clamp-4 text-sm text-muted-foreground">
            {item.summary}
          </p>
        )}
        <div className="mt-auto flex items-end gap-1 pt-1">
          <div className="min-w-0 flex-1 space-y-1 text-xs text-muted-foreground">
            <NewsMeta item={item} />
            <RelatedNews items={item.related} />
          </div>
          <SaveButton item={{ ...item, kind: 'news', source: item.source.name }} className="-my-1" />
        </div>
      </div>
    </li>
  )
}

export function NewsGrid({ items }: { items: NewsItem[] }) {
  return (
    <ul className="news-grid">
      {items.map((item) => (
        <NewsCard key={item.id} item={item} />
      ))}
    </ul>
  )
}
