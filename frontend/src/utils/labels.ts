import {
  Cpu,
  FlaskConical,
  Gamepad2,
  Globe,
  HeartPulse,
  MapPin,
  Palette,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import type { Category, Kind, SearchType, Topic } from '@/types/api'

export const CATEGORY_LABELS: Record<Category, string> = {
  turkey: 'Türkiye',
  world: 'Dünya',
  economy: 'Ekonomi',
  sports: 'Spor',
  science: 'Bilim',
  technology: 'Teknoloji',
  health: 'Sağlık',
  culture: 'Kültür',
  gaming: 'Oyun',
}

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  turkey: MapPin,
  world: Globe,
  economy: TrendingUp,
  sports: Trophy,
  science: FlaskConical,
  technology: Cpu,
  health: HeartPulse,
  culture: Palette,
  gaming: Gamepad2,
}

export const TOPIC_LABELS: Record<Topic, string> = {
  ai: 'Yapay zekâ',
  software: 'Yazılım',
  hardware: 'Donanım',
  security: 'Güvenlik',
}

export const KIND_LABELS: Record<Kind, string> = {
  public_holiday: 'Resmî tatil',
  national: 'Millî gün',
  religious: 'Dinî gün',
  world: 'Dünya günü',
  game_release: 'Oyun çıkışı',
}

export const SEARCH_TYPE_LABELS: Record<SearchType, string> = {
  news: 'Haberler',
  games: 'Oyunlar',
  deals: 'İndirimler',
  giveaways: 'Ücretsiz oyunlar',
  calendar: 'Takvim',
}
