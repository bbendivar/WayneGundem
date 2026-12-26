import { z } from 'zod'

/** Fikstür tek satırlık maçlardan oluştuğu için daha uzun olabilir. */
const MAX_FIXTURES = 40
export const maxCount = (id: string) => (id === 'fixtures' ? MAX_FIXTURES : 12)

/** Kullanıcının bir bölüm için değiştirdiği ayarlar. Bozuk alan yok sayılır. */
export const styleSchema = z
  .object({
    /** Üç sütunlu düzende kaplanan sütun sayısı. */
    width: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().catch(undefined),
    view: z.enum(['list', 'cards', 'slider']).optional().catch(undefined),
    images: z.boolean().optional().catch(undefined),
    shape: z.enum(['wide', 'square', 'circle', 'poster']).optional().catch(undefined),
    /** Başlık satırı. */
    header: z.boolean().optional().catch(undefined),
    /** Alttaki kaynak ve açıklama satırı. */
    footer: z.boolean().optional().catch(undefined),
    /** Kurların adı ve değişimi; kapalıyken yalnızca simge ve fiyat kalır. */
    labels: z.boolean().optional().catch(undefined),
    /** Kurların yanında son 30 günün çizgisi. */
    chart: z.boolean().optional().catch(undefined),
    teams: z.enum(['all', 'turkish', 'foreign']).optional().catch(undefined),
    /** Maç bölümlerinde gizlenen ligler. */
    hiddenLeagues: z.array(z.string()).optional().catch(undefined),
    /** Maçların yayıncısı. */
    channels: z.boolean().optional().catch(undefined),
    /** Maçlar bölümünde son sonuçlar. */
    results: z.boolean().optional().catch(undefined),
    /** Puan durumu gösterilen lig. */
    league: z.string().optional().catch(undefined),
    /** Listelenen en küçük deprem. */
    magnitude: z.number().min(2).max(6).optional().catch(undefined),
    count: z.number().int().min(1).max(MAX_FIXTURES).optional().catch(undefined),
  })
  .optional()
  .catch(undefined)

export type WidgetStyle = NonNullable<z.infer<typeof styleSchema>>
export type Display = Required<WidgetStyle>
export type View = Display['view']
export type Shape = Display['shape']

const BASE: Display = {
  width: 1,
  view: 'list',
  images: true,
  shape: 'wide',
  header: true,
  footer: true,
  labels: true,
  chart: false,
  teams: 'all',
  hiddenLeagues: [],
  channels: true,
  results: true,
  league: '4339',
  magnitude: 3,
  count: 5,
}
const DEFAULTS: Record<string, Partial<Display>> = {
  social: { width: 3, view: 'slider', count: 10 },
  ai: { width: 3 },
  team: { count: 3 },
  matches: { count: 3 },
  fixtures: { count: 8 },
  giveaways: { width: 3, view: 'cards', count: 6 },
  deals: { width: 3, view: 'cards', count: 6 },
  videos: { width: 3, view: 'slider', count: 8 },
  series: { width: 3, view: 'slider', shape: 'poster', count: 8 },
  movies: { width: 3, view: 'slider', shape: 'poster', count: 10 },
}

export const defaultDisplay = (id: string): Display => ({ ...BASE, ...DEFAULTS[id] })

export function displayOf({ id, style = {} }: { id: string; style?: WidgetStyle }): Display {
  const chosen = Object.fromEntries(Object.entries(style).filter(([, value]) => value !== undefined))
  return { ...defaultDisplay(id), ...chosen }
}

/** Kendi özel görünümü olan bölümler; liste/kart/slider seçimi bunlara uymaz. */
const FIXED = new Set([
  'rates',
  'matches',
  'fixtures',
  'trending',
  'events',
  'ai',
  'weather',
  'happenings',
  'wishlist',
  'table',
  'f1',
  'quakes',
  'astrology',
])

export const hasItemViews = (id: string) => !FIXED.has(id)
/** Haber listelerinde kaynak her haberin altında yazar; ayrı bir kaynak satırı yoktur. */
export const hasFooter = (id: string) =>
  // Hava durumunda kaynağın görünmesi lisans koşuludur, bu yüzden kapatılamaz.
  !['latest', 'top', 'trending', 'followed', 'saved', 'weather', 'astrology'].includes(id) && !id.startsWith('news:')
/** Kaç satır gösterileceği seçilebilen bölümler. */
export const hasCount = (id: string) => hasItemViews(id) || isMatches(id) || id === 'quakes'
export const isMatches = (id: string) => id === 'matches' || id === 'fixtures'
export const hasImages = (id: string) => hasItemViews(id) || isMatches(id)
