import { Toggle } from '@/components/shared/toggle'
import { useSettings } from '@/hooks/use-settings'
import { HOME, PAGES } from '@/utils/pages'

/** Sol menüde hangi sayfaların duracağı. */
export function MenuSettings() {
  const { settings, update } = useSettings()
  const { hiddenPages } = settings
  return (
    <>
      <p className="mb-3 text-xs text-muted-foreground">
        Kapattığınız sayfa menüden kalkar, ayarları silinmez. Ana sayfadaki bölümü ayrıca “Özelleştir”den kapatılır.
      </p>
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {PAGES.filter(({ to }) => to !== HOME).map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex items-center gap-2 py-1 text-sm font-medium">
            <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <Toggle
              label={`Menüde ${label}`}
              checked={!hiddenPages.includes(to)}
              onChange={(isShown) =>
                update({ hiddenPages: isShown ? hiddenPages.filter((page) => page !== to) : [...hiddenPages, to] })
              }
            />
          </li>
        ))}
      </ul>
    </>
  )
}
