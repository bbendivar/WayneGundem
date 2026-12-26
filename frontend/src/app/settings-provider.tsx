import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { parseSettings, SETTINGS_KEY, SettingsContext, type Settings } from '@/hooks/use-settings'

function read() {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY))
  } catch {
    return parseSettings(null)
  }
}

/** Kaynaklar, kurlar, takip edilenler ve kaydedilenler; bu tarayıcıda saklanır. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(read)

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // Depolama kapalıysa tercihler yalnızca bu oturumda geçerli olur.
    }
  }, [settings])

  // Başka sekmede kaydedilen, bu sekmenin eski haliyle ezilmesin.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === SETTINGS_KEY && event.newValue) setSettings(parseSettings(event.newValue))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const value = useMemo(
    () => ({
      settings,
      update: (changes: Partial<Settings>) => setSettings((current) => ({ ...current, ...changes })),
    }),
    [settings],
  )
  return <SettingsContext value={value}>{children}</SettingsContext>
}
