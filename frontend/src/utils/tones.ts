import type { CSSProperties } from 'react'
import type { Category } from '@/types/api'

/** Renk açıları (oklch hue). Renk tek başına anlam taşımaz; yanında her zaman ad veya simge vardır. */
export const TONES = {
  blue: 259,
  red: 18,
  amber: 62,
  green: 152,
  teal: 190,
  violet: 295,
  pink: 350,
  orange: 42,
  slate: 262,
} as const
export type Tone = keyof typeof TONES

export const CATEGORY_TONES: Record<Category, Tone> = {
  turkey: 'red',
  world: 'blue',
  economy: 'amber',
  sports: 'green',
  science: 'violet',
  technology: 'teal',
  health: 'pink',
  culture: 'orange',
  gaming: 'violet',
}

export const toneStyle = (tone: Tone) => ({ '--tone': TONES[tone] }) as CSSProperties
