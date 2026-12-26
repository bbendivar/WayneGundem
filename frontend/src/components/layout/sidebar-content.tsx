import { cn } from 'cn'
import { Radio, Settings, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { IconDisc } from '@/components/shared/icon-disc'
import { useSettings } from '@/hooks/use-settings'
import { HOME, PAGES } from '@/utils/pages'
import type { Tone } from '@/utils/tones'
import { ThemeSwitch } from './theme-switch'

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
  const { hiddenPages } = useSettings().settings
  const pages = PAGES.filter(({ to }) => to === HOME || !hiddenPages.includes(to))
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-6 overflow-y-auto p-3">
      <nav aria-label="Ana menü" className="space-y-0.5">
        {pages.map((link) => (
          <SidebarLink key={link.to} {...link} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="space-y-2">
        <SidebarLink to="/ayarlar" label="Ayarlar" icon={Settings} tone="slate" onNavigate={onNavigate} />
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
