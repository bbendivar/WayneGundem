import { ExternalLink } from '@/components/shared/external-link'
import { LanguageTag } from '@/components/shared/language-tag'
import { RemoteImage } from '@/components/shared/remote-image'
import type { SocialTrend } from '@/types/api'
import { formatRelative } from '@/utils/format'

function Meta({ item }: { item: SocialTrend }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
      <LanguageTag language={item.language} />
      {item.volume_text && <span className="font-medium">{item.volume_text}</span>}
      {item.volume_text && item.started_at && <span aria-hidden="true">·</span>}
      {item.started_at && <time dateTime={item.started_at}>{formatRelative(item.started_at)}</time>}
    </p>
  )
}

function TrendCard({ item }: { item: SocialTrend }) {
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-xl bg-secondary">
      {item.image_url && <RemoteImage src={item.image_url} className="aspect-video w-full rounded-none" />}
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-3 leading-snug font-semibold break-words">
          <ExternalLink
            href={item.url}
            lang={item.language}
            className="underline-offset-2 hover:underline"
          >
            {item.title}
          </ExternalLink>
        </h3>
        <Meta item={item} />
        {item.description && (
          <p lang={item.language} className="line-clamp-3 text-sm text-muted-foreground">
            {item.description}
          </p>
        )}
        {item.articles.length > 0 && (
          <ul className="mt-1 space-y-1.5 border-t pt-2 text-sm">
            {item.articles.slice(0, 3).map((article) => (
              <li key={article.url} className="line-clamp-2 text-muted-foreground">
                <ExternalLink href={article.url} className="underline-offset-2 hover:underline">
                  {article.title}
                </ExternalLink>
                {article.publisher && <span className="text-xs"> · {article.publisher}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

export function TrendGrid({ items }: { items: SocialTrend[] }) {
  return (
    <ul className="news-grid">
      {items.map((item) => (
        <TrendCard key={item.id} item={item} />
      ))}
    </ul>
  )
}

/** Görseli olmayan platformlar için sıralı liste. */
export function TrendList({ items }: { items: SocialTrend[] }) {
  return (
    <ol className="divide-y">
      {items.map((item, index) => (
        <li key={item.id} className="flex gap-3 py-3">
          <span className="w-7 shrink-0 text-2xl leading-none font-bold text-primary tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="leading-snug font-semibold break-words">
              <ExternalLink
                href={item.url}
                lang={item.language}
                className="underline-offset-2 hover:underline"
              >
                {item.title}
              </ExternalLink>
            </h3>
            {item.description && (
              <p lang={item.language} className="text-sm text-muted-foreground">
                {item.description}
              </p>
            )}
            <Meta item={item} />
          </div>
        </li>
      ))}
    </ol>
  )
}
