import { Badge } from '@/components/ui/badge'
import { ExternalLink } from '@/components/shared/external-link'
import { SaveButton } from '@/components/saved/save-button'
import { RemoteImage } from '@/components/shared/remote-image'
import type { Giveaway } from '@/types/api'
import { giveawayPeriod } from '@/utils/giveaways'

export function GiveawayGrid({ items }: { items: Giveaway[] }) {
  return (
    <ul className="news-grid">
      {items.map((item) => (
        <li key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl bg-secondary">
          <RemoteImage src={item.image_url} className="aspect-video w-full rounded-none" />
          <div className="flex flex-1 flex-col gap-1 p-3 text-xs text-muted-foreground">
            <h3 className="text-base leading-snug font-semibold break-words text-foreground">
              <ExternalLink href={item.url} className="underline-offset-2 hover:underline">
                {item.title}
              </ExternalLink>
            </h3>
            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              {item.status === 'upcoming' && <Badge className="rounded px-1.5 py-0">Yakında</Badge>}
              <span>{item.platform}</span>
              {item.original_price_text && (
                <span>
                  · Normal fiyatı <s>{item.original_price_text}</s>
                </span>
              )}
            </p>
            <div className="mt-auto flex items-end gap-1 pt-1">
              <p className="min-w-0 flex-1">
                {giveawayPeriod(item)} · Kaynak: {/* Lisans koşulu: kaynağa görünür, etkin bağlantı. */}
                <ExternalLink
                  href={item.source.url}
                  className="text-primary underline underline-offset-2"
                >
                  {item.source.name}
                </ExternalLink>
              </p>
              <SaveButton item={{ ...item, kind: 'giveaway', source: item.platform }} className="-my-1" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
