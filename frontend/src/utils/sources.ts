import type { Category, Publisher, SourceRef, SourceStatus } from '@/types/api'

export const isStale = (source: SourceStatus) =>
  source.status !== 'error' && (source.stale || source.status === 'stale')

export const failedOf = (sources: SourceStatus[]) =>
  sources.filter((source) => source.status === 'error')

/** Bir bloktaki öğelerin geldiği kaynakların durumları. */
export function sourcesOf(items: { source: SourceRef }[], sources: SourceStatus[]) {
  const ids = new Set(items.map((item) => item.source.id))
  return sources.filter((source) => ids.has(source.id))
}

/** Kapalı kaynak kaydı `sports:aa` (tek kategori) ya da `aa` (her yer) biçimindedir. */
export const isSourceOpen = (hidden: string[], id: string, category: Category) =>
  !hidden.includes(id) && !hidden.includes(`${category}:${id}`)

export function toggleSource(
  hidden: string[],
  { source: { id }, categories }: Publisher,
  category: Category,
  open: boolean,
) {
  const entry = `${category}:${id}`
  if (!open) return [...hidden, entry]
  // Her yerde kapalı kaynak tek bölümde açılınca öbürlerinde kapalı kalır.
  const others = hidden.includes(id) ? categories.filter((c) => c !== category).map((c) => `${c}:${id}`) : []
  return [...new Set([...hidden.filter((item) => item !== id && item !== entry), ...others])]
}
