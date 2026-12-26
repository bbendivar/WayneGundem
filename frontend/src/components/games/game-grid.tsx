import { ExternalLink } from '@/components/shared/external-link'
import { SaveButton } from '@/components/saved/save-button'
import { RemoteImage } from '@/components/shared/remote-image'
import type { Game, GameDeal } from '@/types/api'
import { formatDateTime, formatDay } from '@/utils/format'
import { PriceTag } from './price-tag'

function releaseText(item: Game) {
  return item.release_date ? formatDay(item.release_date) : item.release_date_text
}

/** Oyun ve indirim kartları. */
export function GameGrid({ items }: { items: (Game | GameDeal)[] }) {
  return (
    <ul className="card-grid">
      {items.map((item) => {
        const release = 'release_date' in item ? releaseText(item) : null
        const endsAt = 'ends_at' in item ? item.ends_at : null
        return (
          <li key={item.id} className="min-w-0 space-y-1">
            <RemoteImage src={item.image_url} className="aspect-[92/43] w-full" />
            <h3 className="text-sm leading-snug font-medium break-words">
              <ExternalLink href={item.url} className="underline-offset-2 hover:underline">
                {item.title}
              </ExternalLink>
            </h3>
            {item.price && <PriceTag price={item.price} />}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <p className="min-w-0 flex-1">
                {item.store}
                {release && ` · ${release}`}
              </p>
              <SaveButton
                item={{ ...item, kind: 'ends_at' in item ? 'deal' : 'game', source: item.store }}
                className="-my-1"
              />
            </div>
            {endsAt && (
              <p className="text-xs text-muted-foreground">Bitiş: {formatDateTime(endsAt)}</p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
