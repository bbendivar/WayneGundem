import { Check, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { PriceTag } from '@/components/games/price-tag'
import { ExternalLink } from '@/components/shared/external-link'
import { RemoteImage } from '@/components/shared/remote-image'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useGamePrices } from '@/hooks/queries'
import { useSyncedState } from '@/hooks/use-synced-state'
import { useSettings, type Wish } from '@/hooks/use-settings'
import type { GamePrice } from '@/types/api'
import { isReached, wishId } from '@/utils/wishlist'

function WishRow({ wish, price }: { wish: Wish; price: GamePrice | undefined }) {
  const { settings, update } = useSettings()
  const [target, setTarget] = useSyncedState(wish.target?.toString() ?? '')
  const reached = isReached(wish, price)
  const commit = () => {
    const value = Number(target)
    const next = target !== '' && Number.isFinite(value) && value > 0 ? value : null
    if (next === null) setTarget('')
    update({
      wishlist: settings.wishlist.map((other) => (other.id === wish.id ? { ...other, target: next } : other)),
    })
  }
  return (
    <li className="flex gap-3 py-2.5">
      <RemoteImage src={wish.image_url} className="hidden h-12 w-20 shrink-0 @sm:block" />
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-sm leading-snug font-medium break-words">
          {price ? (
            <ExternalLink href={price.url} className="underline-offset-2 hover:underline">
              {wish.title}
            </ExternalLink>
          ) : (
            wish.title
          )}
        </h3>
        {price ? (
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <div className="text-foreground">
              <PriceTag price={price.price} />
            </div>
            {price.store}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Fiyat bilgisi yok</p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-1.5">
            Hedef $
            <Input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              aria-label={`${wish.title}: hedef fiyat (dolar)`}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              onBlur={commit}
              onKeyDown={(event) => event.key === 'Enter' && commit()}
              className="h-7 w-20 px-2 text-sm text-foreground"
            />
          </label>
          {reached && (
            <span className="flex items-center gap-1 font-semibold text-success">
              <Check aria-hidden="true" className="size-3.5" />
              Hedefinize indi
            </span>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`${wish.title}: listeden çıkar`}
        title="Listeden çıkar"
        onClick={() => update({ wishlist: settings.wishlist.filter(({ id }) => id !== wish.id) })}
      >
        <Trash2 />
      </Button>
    </li>
  )
}

/** İstek listesi; fiyatı hedefe inenler üstte. */
export function Wishlist() {
  const { wishlist } = useSettings().settings
  const query = useGamePrices(wishlist.map(({ id }) => id))
  if (wishlist.length === 0) {
    return (
      <EmptyState>
        Listeniz boş.{' '}
        <Link to="/oyunlar?tab=fiyat" className="text-primary underline underline-offset-2">
          Oyun arayıp
        </Link>{' '}
        kalp simgesine basın, sonra hedef fiyatınızı yazın.
      </EmptyState>
    )
  }
  return (
    <QueryState query={query}>
      {({ data, sources }) => {
        const rows = wishlist
          .map((wish) => ({ wish, price: data.items.find((item) => wishId(item) === wish.id) }))
          .sort((a, b) => Number(isReached(b.wish, b.price)) - Number(isReached(a.wish, a.price)))
        return (
          <>
            <div className="list-columns">
              <ul className="divide-y">
                {rows.map(({ wish, price }) => (
                  <WishRow key={wish.id} wish={wish} price={price} />
                ))}
              </ul>
            </div>
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}
