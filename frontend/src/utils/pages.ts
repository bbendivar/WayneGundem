import {
  Activity,
  Bookmark,
  Bot,
  Calendar,
  Clapperboard,
  Compass,
  Cpu,
  Gamepad2,
  House,
  MessagesSquare,
  MoonStar,
  Newspaper,
  Search,
  SquarePlay,
  Sunrise,
  Ticket,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import type { Tone } from './tones'

/** Sol menü; ana sayfa dışındakiler ayarlardan gizlenebilir. */
export const PAGES = [
  { to: '/', label: 'Ana sayfa', icon: House, tone: 'blue' },
  { to: '/ozet', label: 'Günün özeti', icon: Sunrise, tone: 'amber' },
  { to: '/kesfet', label: 'Keşfet', icon: Compass, tone: 'teal' },
  { to: '/haberler', label: 'Haberler', icon: Newspaper, tone: 'red' },
  { to: '/sosyal', label: 'Sosyal medya', icon: MessagesSquare, tone: 'pink' },
  { to: '/yapay-zeka', label: 'Yapay zekâ', icon: Bot, tone: 'violet' },
  { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, tone: 'orange' },
  { to: '/teknoloji', label: 'Teknoloji', icon: Cpu, tone: 'teal' },
  { to: '/ekonomi', label: 'Ekonomi', icon: TrendingUp, tone: 'amber' },
  { to: '/spor', label: 'Spor', icon: Trophy, tone: 'green' },
  { to: '/film-dizi', label: 'Film ve dizi', icon: Clapperboard, tone: 'violet' },
  { to: '/videolar', label: 'YouTube', icon: SquarePlay, tone: 'red' },
  { to: '/depremler', label: 'Depremler', icon: Activity, tone: 'orange' },
  { to: '/astroloji', label: 'Astroloji', icon: MoonStar, tone: 'violet' },
  { to: '/takvim', label: 'Takvim', icon: Calendar, tone: 'blue' },
  { to: '/etkinlikler', label: 'Etkinlikler', icon: Ticket, tone: 'violet' },
  { to: '/kaydedilenler', label: 'Kaydedilenler', icon: Bookmark, tone: 'blue' },
  { to: '/arama', label: 'Arama', icon: Search, tone: 'slate' },
] satisfies { to: string; label: string; icon: LucideIcon; tone: Tone }[]

export const HOME = '/'
