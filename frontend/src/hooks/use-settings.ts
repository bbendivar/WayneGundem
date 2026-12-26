import { createContext, useContext } from 'react'
import { z } from 'zod'
import { categorySchema } from '@/types/api'
import { SIGN_IDS } from '@/utils/signs'

const DEFAULTS = {
  // İngilizce oyun siteleri istenirse Özelleştir'den açılır.
  hiddenSources: ['pcgamer', 'rps', 'eurogamer'],
  hiddenPages: [],
  hiddenCategories: [],
  rates: ['XAU'],
  followed: [],
  muted: [],
  team: null,
  place: null,
  sign: null,
  saved: [],
  wishlist: [],
  alerts: [],
  groupNews: true,
  channels: [],
  notify: {
    enabled: false,
    match: true,
    minutes: 30,
    rates: true,
    giveaways: true,
    quakes: false,
    quakeMagnitude: 4.5,
  },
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

const channelSchema = z.object({ url: z.string().regex(/^https:/), title: z.string() })
const notifySchema = z.object({
  enabled: z.boolean(),
  /** Seçili takımın maçı. */
  match: z.boolean(),
  /** Maçtan kaç dakika önce. */
  minutes: z.number().int().min(5).max(180),
  rates: z.boolean(),
  giveaways: z.boolean(),
  quakes: z.boolean(),
  quakeMagnitude: z.number().min(2).max(9),
})

/** Alanlardan biri bozuksa yalnızca o alan varsayılana döner. */
const settingsSchema = z.object({
  /** Kapatılan yayıncılar: `sports:aa` tek kategoride, `aa` her yerde. */
  hiddenSources: z.array(z.string()).catch(DEFAULTS.hiddenSources),
  /** Sol menüden kaldırılan sayfaların adresleri. */
  hiddenPages: z.array(z.string()).catch(DEFAULTS.hiddenPages),
  /** Bütünüyle kapatılan haber kategorileri. */
  hiddenCategories: z.array(categorySchema).catch(DEFAULTS.hiddenCategories),
  /** Ana sayfadaki döviz ve altın bölümünde görünenler. */
  rates: z.array(z.string()).catch(DEFAULTS.rates),
  /** Takip edilen ve haberleri gizlenen kelimeler. */
  followed: z.array(z.string()).catch(DEFAULTS.followed),
  muted: z.array(z.string()).catch(DEFAULTS.muted),
  team: z.string().nullable().catch(DEFAULTS.team),
  place: placeSchema.nullable().catch(DEFAULTS.place),
  /** Astroloji sayfasında seçilen burç. */
  sign: z.enum(SIGN_IDS).nullable().catch(DEFAULTS.sign),
  saved: z.array(savedSchema).catch(DEFAULTS.saved),
  wishlist: z.array(wishSchema).catch(DEFAULTS.wishlist),
  alerts: z.array(alertSchema).catch(DEFAULTS.alerts),
  /** Aynı olayı anlatan haberler tek satırda. */
  groupNews: z.boolean().catch(DEFAULTS.groupNews),
  /** Takip edilen YouTube kanallarının akışları. */
  channels: z.array(channelSchema).catch(DEFAULTS.channels),
  notify: notifySchema.catch(DEFAULTS.notify),
})
export type Settings = z.infer<typeof settingsSchema>
export type SavedItem = z.infer<typeof savedSchema>
export type Wish = z.infer<typeof wishSchema>
export type Channel = z.infer<typeof channelSchema>
export type NotifySettings = z.infer<typeof notifySchema>
export type RateAlert = z.infer<typeof alertSchema>

export const SETTINGS_KEY = 'gundem-ayarlar'
/**
 * Önceki sürümün kaydı; yalnızca yeni kayıt yokken okunur, hiç yazılmaz. O sürümle açık kalan
 * sekmeler bu anahtarı sürekli geri yazdığı için ayarlar yeni anahtara taşındı.
 */
export const OLD_SETTINGS_KEY = 'gundem-tercihler'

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
