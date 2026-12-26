import {
  Activity,
  Bookmark,
  Bot,
  CalendarClock,
  CalendarDays,
  Clock,
  Clapperboard,
  CloudSun,
  Flag,
  Flame,
  Gift,
  Heart,
  Layers,
  ListOrdered,
  MoonStar,
  Newspaper,
  Rss,
  Search,
  Shield,
  SquarePlay,
  Star,
  Tag,
  Ticket,
  Trophy,
  Tv,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { z } from 'zod'
import { categorySchema, type Category } from '@/types/api'
import { styleSchema } from './display'
import { CATEGORY_ICONS, CATEGORY_LABELS } from './labels'
import { CATEGORY_TONES, type Tone } from './tones'

/**
 * Ana sayfadaki bir bölüm. `source:<yayıncı>` ve `feed:<adres>` kimlikleri kullanıcının
 * eklediği kaynaklardır; adları `title` içinde saklanır.
 */
const widgetSchema = z.object({
  id: z.string(),
  visible: z.boolean(),
  title: z.string().optional(),
  /** Eklenen akış ayrı kutu olmak yerine bu kategorinin haberlerine karışır. */
  into: categorySchema.optional().catch(undefined),
  style: styleSchema,
})
export type Widget = z.infer<typeof widgetSchema>

export type WidgetMeta = {
  title: string
  description?: string
  icon: LucideIcon
  tone: Tone
  more?: { to: string; label: string }
}

const news = (category: Category): WidgetMeta => ({
  title: CATEGORY_LABELS[category],
  icon: CATEGORY_ICONS[category],
  tone: CATEGORY_TONES[category],
  more: { to: `/haberler?category=${category}`, label: 'Tümü' },
})

/** Yerleşik bölümler, varsayılan sırasıyla. */
const BUILT_IN: Record<string, WidgetMeta> = {
  latest: { title: 'Son haberler', icon: Clock, tone: 'blue', more: { to: '/haberler', label: 'Tümü' } },
  top: {
    title: 'Öne çıkanlar',
    icon: Layers,
    tone: 'red',
    more: { to: '/ozet', label: 'Özet' },
  },
  weather: { title: 'Hava durumu', icon: CloudSun, tone: 'blue' },
  'news:turkey': news('turkey'),
  rates: { title: 'Döviz ve altın', icon: Wallet, tone: 'amber', more: { to: '/ekonomi', label: 'Tümü' } },
  followed: { title: 'Takip ettiklerim', icon: Star, tone: 'violet' },
  team: { title: 'Takımım', icon: Shield, tone: 'green', more: { to: '/spor', label: 'Tümü' } },
  'news:world': news('world'),
  'news:economy': news('economy'),
  matches: { title: 'Maçlar', icon: Trophy, tone: 'green', more: { to: '/spor', label: 'Tümü' } },
  fixtures: { title: 'Fikstür', icon: CalendarClock, tone: 'green', more: { to: '/spor', label: 'Tümü' } },
  table: { title: 'Puan durumu', icon: ListOrdered, tone: 'green', more: { to: '/spor', label: 'Tümü' } },
  f1: { title: 'Formula 1', icon: Flag, tone: 'red', more: { to: '/formula-1', label: 'Tümü' } },
  'news:sports': news('sports'),
  'news:technology': news('technology'),
  trending: {
    title: 'Gündemdeki terimler',
    description: 'Son 24 saatte en az iki kaynağın başlığında geçen terimler.',
    icon: Flame,
    tone: 'red',
  },
  'news:gaming': news('gaming'),
  'news:health': news('health'),
  events: { title: 'Yaklaşan günler', icon: CalendarDays, tone: 'teal', more: { to: '/takvim', label: 'Takvim' } },
  happenings: {
    title: 'Etkinlikler',
    icon: Ticket,
    tone: 'violet',
    more: { to: '/etkinlikler', label: 'Tümü' },
  },
  quakes: { title: 'Son depremler', icon: Activity, tone: 'orange', more: { to: '/depremler', label: 'Tümü' } },
  astrology: { title: 'Burcum', icon: MoonStar, tone: 'violet', more: { to: '/astroloji', label: 'Tümü' } },
  videos: { title: 'YouTube kanallarım', icon: SquarePlay, tone: 'red', more: { to: '/videolar', label: 'Tümü' } },
  series: { title: 'Televizyonda diziler', icon: Tv, tone: 'violet', more: { to: '/film-dizi', label: 'Tümü' } },
  movies: { title: 'Filmler', icon: Clapperboard, tone: 'blue', more: { to: '/film-dizi', label: 'Tümü' } },
  'news:science': news('science'),
  'news:culture': news('culture'),
  social: {
    title: 'Türkiye ne arıyor?',
    description: 'Google’da şu anda aranması hızla artan konular.',
    icon: Search,
    tone: 'blue',
    more: { to: '/sosyal', label: 'Sosyal medya' },
  },
  ai: {
    title: 'Yapay zekâda son durum',
    icon: Bot,
    tone: 'violet',
    more: { to: '/yapay-zeka', label: 'Tüm sıralamalar' },
  },
  giveaways: {
    title: 'Ücretsiz oyunlar',
    icon: Gift,
    tone: 'pink',
    more: { to: '/oyunlar?tab=ucretsiz', label: 'Tümü' },
  },
  deals: { title: 'Oyun indirimleri', icon: Tag, tone: 'green', more: { to: '/oyunlar?tab=indirimler', label: 'Tümü' } },
  wishlist: {
    title: 'Oyun istek listem',
    icon: Heart,
    tone: 'pink',
    more: { to: '/oyunlar?tab=fiyat', label: 'Oyun ekle' },
  },
  saved: {
    title: 'Sonra oku',
    icon: Bookmark,
    tone: 'blue',
    more: { to: '/kaydedilenler', label: 'Tümü' },
  },
}

export const DEFAULT_WIDGETS: Widget[] = Object.keys(BUILT_IN).map((id) => ({ id, visible: true }))

/** `news:world` → `world`; önek uymuyorsa `undefined`. */
export const idAfter = (prefix: 'source:' | 'feed:' | 'news:', id: string) =>
  id.startsWith(prefix) ? id.slice(prefix.length) : undefined

export const categoryOf = (id: string) => categorySchema.safeParse(idAfter('news:', id)).data

export const isAdded = ({ id }: Widget) => !Object.hasOwn(BUILT_IN, id)

export function metaOf({ id, title = '' }: Widget): WidgetMeta {
  if (Object.hasOwn(BUILT_IN, id)) return { ...BUILT_IN[id] }
  const source = idAfter('source:', id)
  if (source === undefined) return { title, icon: Rss, tone: 'orange' }
  const more = { to: `/haberler?source=${encodeURIComponent(source)}`, label: 'Tümü' }
  return { title, icon: Newspaper, tone: 'slate', more }
}

/** Kayıtlı düzeni okur: tanınmayan kayıtları atar, sonradan gelen yerleşik bölümleri sona ekler. */
export function parseWidgets(raw: string | null, defaults = DEFAULT_WIDGETS): Widget[] {
  let stored: unknown
  try {
    stored = JSON.parse(raw ?? '')
  } catch {
    return defaults
  }
  const parsed = z.array(widgetSchema).safeParse(stored)
  if (!parsed.success) return defaults
  const known = parsed.data.filter(
    (widget) =>
      !isAdded(widget) ||
      (widget.title && (idAfter('source:', widget.id) || idAfter('feed:', widget.id))),
  )
  const missing = defaults.filter(({ id }) => !known.some((widget) => widget.id === id))
  // Map ilk konumu korur; aynı kimlik iki kez görünmez.
  return [...new Map([...known, ...missing].map((widget) => [widget.id, widget])).values()]
}

export function moveWidget(widgets: Widget[], id: string, to: number) {
  const from = widgets.findIndex((widget) => widget.id === id)
  if (from < 0 || from === to || to < 0 || to >= widgets.length) return widgets
  const next = widgets.filter((widget) => widget.id !== id)
  next.splice(to, 0, widgets[from])
  return next
}

/** Varsayılan sıra ve görünüm; kullanıcının eklediği kaynaklar silinmez, sona alınır. */
export const resetWidgets = (widgets: Widget[], defaults = DEFAULT_WIDGETS): Widget[] => [
  ...defaults,
  ...widgets.filter(isAdded).map(({ id, title, into }) => ({ id, title, into, visible: true })),
]
