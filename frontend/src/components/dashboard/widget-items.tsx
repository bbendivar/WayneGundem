import { PriceTag } from '@/components/games/price-tag'
import { ItemView } from '@/components/items/item-view'
import { ExternalLink } from '@/components/shared/external-link'
import type { GameDeal, Giveaway, SocialTrend } from '@/types/api'
import type { Display } from '@/utils/display'
import { formatDateTime, formatRelative } from '@/utils/format'
import { giveawayPeriod } from '@/utils/giveaways'

type ItemsProps<T> = { items: T[]; display: Display }

export function GiveawayItems({ items, display }: ItemsProps<Giveaway>) {
  return (
    <ItemView
      display={display}
      items={items.map((item) => ({
        ...item,
        save: { ...item, kind: 'giveaway', source: item.platform },
        meta: (
          <>
            <p>
              {item.status === 'upcoming' && 'Yakında · '}
              {item.platform}
              {item.original_price_text && (
                <>
                  {' · '}Normal fiyatı <s>{item.original_price_text}</s>
                </>
              )}
            </p>
            <p>
              {giveawayPeriod(item)} · Kaynak: {/* Lisans koşulu: kaynağa görünür, etkin bağlantı. */}
              <ExternalLink
                href={item.source.url}
                className="relative z-10 text-primary underline underline-offset-2"
              >
                {item.source.name}
              </ExternalLink>
            </p>
          </>
        ),
      }))}
    />
  )
}

export function DealItems({ items, display }: ItemsProps<GameDeal>) {
  return (
    <ItemView
      display={display}
      items={items.map((item) => ({
        ...item,
        save: { ...item, kind: 'deal', source: item.store },
        meta: (
          <>
            <div className="text-foreground">
              <PriceTag price={item.price} />
            </div>
            <p>
              {item.store}
              {item.ends_at && ` · Bitiş: ${formatDateTime(item.ends_at)}`}
            </p>
          </>
        ),
      }))}
    />
  )
}

export function TrendItems({ items, display }: ItemsProps<SocialTrend>) {
  return (
    <ItemView
      display={display}
      items={items.map((item) => ({
        ...item,
        meta: (
          <>
            <p>
              {[item.volume_text, item.started_at && formatRelative(item.started_at)]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {item.articles[0] && (
              <p className="mt-1 line-clamp-2">
                <ExternalLink
                  href={item.articles[0].url}
                  className="relative z-10 underline-offset-2 hover:underline"
                >
                  {item.articles[0].title}
                </ExternalLink>
              </p>
            )}
          </>
        ),
      }))}
    />
  )
}
