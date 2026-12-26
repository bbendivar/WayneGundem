import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { OLD_SETTINGS_KEY, parseSettings, SETTINGS_KEY, SettingsContext, type Settings } from '@/hooks/use-settings'

function read() {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(OLD_SETTINGS_KEY))
  } catch {
    return parseSettings(null)
  }
}

/** Kaynaklar, kurlar, takip edilenler ve kaydedilenler; bu tarayıcıda saklanır. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(read)
  const latest = useRef(settings)

  // Başka sekmeden gelen kayıt geri yazılmaz: güncellemeden önce açılmış bir sekme,
  // tanımadığı yeni ayarları silerek yazar ve öteki sekmedeki değişikliği geri alırdı.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== SETTINGS_KEY || !event.newValue) return
      latest.current = parseSettings(event.newValue)
      setSettings(latest.current)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const update = useCallback((changes: Partial<Settings>) => {
    latest.current = { ...latest.current, ...changes }
    setSettings(latest.current)
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(latest.current))
    } catch {
      // Depolama kapalıysa tercihler yalnızca bu oturumda geçerli olur.
    }
  }, [])

  const value = useMemo(() => ({ settings, update }), [settings, update])
  return <SettingsContext value={value}>{children}</SettingsContext>
}
