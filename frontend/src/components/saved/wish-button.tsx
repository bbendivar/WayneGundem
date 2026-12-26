import { cn } from 'cn'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/hooks/use-settings'
import type { GamePrice } from '@/types/api'
import { MAX_WISHES, wishId } from '@/utils/wishlist'

export function WishButton({ item }: { item: GamePrice }) {
  const { settings, update } = useSettings()
  const { wishlist } = settings
  const id = wishId(item)
  if (!id) return null
  const isAdded = wishlist.some((wish) => wish.id === id)
  const isFull = !isAdded && wishlist.length >= MAX_WISHES
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={isAdded}
      aria-label={`İstek listesi: ${item.title}`}
      title={isFull ? 'İstek listesi dolu' : isAdded ? 'İstek listesinden çıkar' : 'İstek listesine ekle'}
      disabled={isFull}
      className={cn('rounded-full', isAdded && 'text-primary')}
      onClick={() =>
        update({
          wishlist: isAdded
            ? wishlist.filter((wish) => wish.id !== id)
            : [...wishlist, { id, title: item.title, image_url: item.image_url, target: null }],
        })
      }
    >
      <Heart className={cn(isAdded && 'fill-current')} />
    </Button>
  )
}
