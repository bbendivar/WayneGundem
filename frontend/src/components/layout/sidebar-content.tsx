import { cn } from 'cn'
import {
  Bookmark,
  Bot,
  Calendar,
  Compass,
  Cpu,
  Gamepad2,
  House,
  MessagesSquare,
  Newspaper,
  Radio,
  Search,
  Ticket,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { NavLink } from 'react-router'
import { IconDisc } from '@/components/shared/icon-disc'
import type { Tone } from '@/utils/tones'
import { ThemeSwitch } from './theme-switch'

const LINKS = [
  { to: '/', label: 'Ana sayfa', icon: House, tone: 'blue' },
  { to: '/kesfet', label: 'Keşfet', icon: Compass, tone: 'teal' },
  { to: '/haberler', label: 'Haberler', icon: Newspaper, tone: 'red' },
  { to: '/sosyal', label: 'Sosyal medya', icon: MessagesSquare, tone: 'pink' },
  { to: '/yapay-zeka', label: 'Yapay zekâ', icon: Bot, tone: 'violet' },
  { to: '/oyunlar', label: 'Oyunlar', icon: Gamepad2, tone: 'orange' },
  { to: '/teknoloji', label: 'Teknoloji', icon: Cpu, tone: 'teal' },
  { to: '/ekonomi', label: 'Ekonomi', icon: TrendingUp, tone: 'amber' },
  { to: '/spor', label: 'Spor', icon: Trophy, tone: 'green' },
  { to: '/takvim', label: 'Takvim', icon: Calendar, tone: 'blue' },
  { to: '/etkinlikler', label: 'Etkinlikler', icon: Ticket, tone: 'violet' },
  { to: '/kaydedilenler', label: 'Kaydedilenler', icon: Bookmark, tone: 'blue' },
  { to: '/arama', label: 'Arama', icon: Search, tone: 'slate' },
] satisfies { to: string; label: string; icon: LucideIcon; tone: Tone }[]

function SidebarLink({
  to,
  label,
  icon,
  tone,
  onNavigate,
}: {
  to: string
  label: string
  icon: LucideIcon
  tone: Tone
  onNavigate?: () => void
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-full p-1.5 pr-4 text-[0.9375rem] font-medium',
          isActive
            ? 'bg-card-solid font-semibold text-foreground shadow-sm'
            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
        )
      }
    >
      <IconDisc icon={icon} tone={tone} className="size-8" />
      {label}
    </NavLink>
  )
}

/** Masaüstü kenar çubuğu ile mobil çekmecenin ortak içeriği. */
export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-6 overflow-y-auto p-3">
      <nav aria-label="Ana menü" className="space-y-0.5">
        {LINKS.map((link) => (
          <SidebarLink key={link.to} {...link} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="space-y-2">
        <SidebarLink
          to="/kaynaklar"
          label="Kaynak durumu"
          icon={Radio}
          tone="slate"
          onNavigate={onNavigate}
        />
        <ThemeSwitch />
      </div>
    </div>
  )
}
