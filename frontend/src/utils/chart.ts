import type { PricePoint } from '@/types/api'

/** Noktaları 0-100 arası konuma çevirir; çizgi üstten ve alttan biraz boşluk bırakır. */
export function scale(points: PricePoint[]) {
  const values = points.map(({ value }) => value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const last = Math.max(points.length - 1, 1)
  const spots = values.map((value, index) => ({
    x: (index / last) * 100,
    y: 94 - ((value - min) / span) * 88,
  }))
  const path = spots.map(({ x, y }, index) => `${index ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')
  return { min, max, spots, path }
}
