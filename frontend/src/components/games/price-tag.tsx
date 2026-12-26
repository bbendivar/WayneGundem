import { Badge } from '@/components/ui/badge'
import type { Price } from '@/types/api'
import { formatMoney } from '@/utils/format'

export function PriceTag({ price }: { price: Price }) {
  const { current, original, currency, discount_percent } = price
  const isDiscounted = original !== null && original > current
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
      <span className="font-semibold tabular-nums">
        {current === 0 ? 'Ücretsiz' : formatMoney(current, currency)}
      </span>
      {isDiscounted && (
        <span className="text-xs text-muted-foreground tabular-nums">
          <span className="sr-only">Önceki fiyat </span>
          <s>{formatMoney(original, currency)}</s>
        </span>
      )}
      {discount_percent > 0 && (
        <Badge className="rounded px-1.5 py-0 tabular-nums">
          <span className="sr-only">İndirim </span>%{Math.round(discount_percent)}
        </Badge>
      )}
    </p>
  )
}
