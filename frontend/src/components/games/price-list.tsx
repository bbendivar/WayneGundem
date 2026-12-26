import { ExternalLink } from '@/components/shared/external-link'
import { WishButton } from '@/components/saved/wish-button'
import { RemoteImage } from '@/components/shared/remote-image'
import type { GamePrice } from '@/types/api'
import { formatDateTime, formatDay, formatMoney } from '@/utils/format'
import { PriceTag } from './price-tag'

function lowDate(date: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return formatDay(date)
  return Number.isNaN(Date.parse(date)) ? date : formatDateTime(date)
}

export function PriceList({ items }: { items: GamePrice[] }) {
  return (
    <>
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3 py-2.5">
            <RemoteImage src={item.image_url} className="h-12 w-24 shrink-0" />
            <div className="min-w-0 flex-1 gap-4 sm:flex sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-sm leading-snug font-medium break-words">
                  <ExternalLink href={item.url} className="underline-offset-2 hover:underline">
                    {item.title}
                  </ExternalLink>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {item.store} · {item.source.name}
                </p>
              </div>
              <div className="mt-1 sm:mt-0 sm:shrink-0">
                <PriceTag price={item.price} />
                <p className="text-xs text-muted-foreground">
                  {item.all_time_low
                    ? `En düşük: ${formatMoney(item.all_time_low.amount, item.all_time_low.currency)} (${
                        item.all_time_low.date
                          ? lowDate(item.all_time_low.date)
                          : 'tarihi bilinmiyor'
                      })`
                    : 'En düşük fiyat bilgisi yok'}
                </p>
              </div>
            </div>
            <WishButton item={item} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        “En düşük”, tüm zamanların bilinen en düşük fiyatıdır. Tam fiyat geçmişi mevcut değildir.
      </p>
    </>
  )
}
