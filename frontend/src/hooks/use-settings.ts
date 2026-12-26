import { createContext, useContext } from 'react'
import { z } from 'zod'

const DEFAULTS = {
  // İngilizce oyun siteleri istenirse Özelleştir'den açılır.
  hiddenSources: ['pcgamer', 'rps', 'eurogamer'],
  rates: ['XAU'],
  followed: [],
  muted: [],
  team: null,
  place: null,
  saved: [],
  wishlist: [],
  alerts: [],
}

const placeSchema = z.object({
  name: z.string(),
  region: z.string(),
  latitude: z.number(),
  longitude: z.number(),
})
const savedSchema = z.object({
  url: z.string().regex(/^https?:/),
  title: z.string(),
  image_url: z.string().nullable(),
  /** Kaynağın ya da mağazanın adı. */
  source: z.string(),
  kind: z.enum(['news', 'game', 'deal', 'giveaway']),
  saved_at: z.string(),
})
const wishSchema = z.object({
  /** CheapShark oyun kimliği. */
  id: z.string().regex(/^\d+$/),
  title: z.string(),
  image_url: z.string().nullable(),
  /** Hedef fiyat (USD). */
  target: z.number().positive().nullable(),
})
const alertSchema = z.object({
  code: z.string(),
  direction: z.enum(['above', 'below']),
  value: z.number().positive(),
})

/** Alanlardan biri bozuksa yalnızca o alan varsayılana döner. */
const settingsSchema = z.object({
  /** Kapatılan yayıncılar: `sports:aa` tek kategoride, `aa` her yerde. */
  hiddenSources: z.array(z.string()).catch(DEFAULTS.hiddenSources),
  /** Ana sayfadaki döviz ve altın bölümünde görünenler. */
  rates: z.array(z.string()).catch(DEFAULTS.rates),
  /** Takip edilen ve haberleri gizlenen kelimeler. */
  followed: z.array(z.string()).catch(DEFAULTS.followed),
  muted: z.array(z.string()).catch(DEFAULTS.muted),
  team: z.string().nullable().catch(DEFAULTS.team),
  place: placeSchema.nullable().catch(DEFAULTS.place),
  saved: z.array(savedSchema).catch(DEFAULTS.saved),
  wishlist: z.array(wishSchema).catch(DEFAULTS.wishlist),
  alerts: z.array(alertSchema).catch(DEFAULTS.alerts),
})
export type Settings = z.infer<typeof settingsSchema>
export type SavedItem = z.infer<typeof savedSchema>
export type Wish = z.infer<typeof wishSchema>
export type RateAlert = z.infer<typeof alertSchema>

export const SETTINGS_KEY = 'gundem-tercihler'

export function parseSettings(raw: string | null): Settings {
  try {
    return settingsSchema.parse(JSON.parse(raw ?? ''))
  } catch {
    return DEFAULTS
  }
}

type SettingsContextValue = {
  settings: Settings
  update: (changes: Partial<Settings>) => void
}

export const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULTS,
  update: () => {},
})

export const useSettings = () => useContext(SettingsContext)
