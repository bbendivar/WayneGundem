import { z } from 'zod'
import { GENERAL_KEY, LAYOUTS_KEY } from '@/hooks/use-layouts'
import { OLD_SETTINGS_KEY, SETTINGS_KEY } from '@/hooks/use-settings'

const KEYS = [GENERAL_KEY, LAYOUTS_KEY, SETTINGS_KEY, OLD_SETTINGS_KEY, 'gundem-tema']

const backupSchema = z.object({
  app: z.literal('gundem'),
  version: z.literal(1),
  data: z.record(z.string(), z.string()),
})
export type Backup = z.infer<typeof backupSchema>

export function createBackup(storage: Storage): Backup {
  const entries = KEYS.flatMap((key) => {
    const value = storage.getItem(key)
    return value === null ? [] : [[key, value]]
  })
  return { app: 'gundem', version: 1, data: Object.fromEntries(entries) }
}

/** Dosya bu uygulamanın yedeği değilse `null`. */
export function readBackup(text: string): Backup | null {
  try {
    return backupSchema.parse(JSON.parse(text))
  } catch {
    return null
  }
}

/** Yalnızca bilinen anahtarlar yazılır; içerikleri sayfa açılırken ayrıca doğrulanır. */
export function restoreBackup({ data }: Backup, storage: Storage) {
  for (const key of KEYS) {
    if (key in data) storage.setItem(key, data[key])
    else storage.removeItem(key)
  }
}
