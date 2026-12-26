import { useSearchParams } from 'react-router'
import type { z } from 'zod'

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Filtreleri URL'de tutar; geçersiz değerleri yok sayar. */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams()

  const text = (key: string) => params.get(key)?.trim() || undefined
  const date = (key: string) => {
    const value = text(key)
    return value && DATE.test(value) ? value : undefined
  }
  const oneOf = <T,>(key: string, schema: z.ZodType<T>) => schema.safeParse(params.get(key)).data

  const update = (changes: Record<string, string | undefined>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  return { text, date, oneOf, update }
}
