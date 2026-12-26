import type { Wish } from '@/hooks/use-settings'
import type { GamePrice } from '@/types/api'

/** CheapShark'ın tek istekte verdiği en yüksek oyun sayısı. */
export const MAX_WISHES = 25

/** `cheapshark:612` → `612` */
export const wishId = ({ id }: Pick<GamePrice, 'id'>) => /^cheapshark:(\d+)$/.exec(id)?.[1]

export const isReached = ({ target }: Wish, price: GamePrice | undefined) =>
  target !== null && price !== undefined && price.price.current <= target
