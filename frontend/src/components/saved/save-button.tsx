import { cn } from 'cn'
import { Bookmark } from 'lucide-react'
import { useSettings, type SavedItem } from '@/hooks/use-settings'

const MAX_SAVED = 300

export type Savable = Omit<SavedItem, 'saved_at'>

/** Haberi, oyunu ya da indirimi "Sonra oku" listesine ekler, ikinci basışta çıkarır. */
export function SaveButton({ item, className }: { item: Savable; className?: string }) {
  const { settings, update } = useSettings()
  const isSaved = settings.saved.some(({ url }) => url === item.url)
  const label = isSaved ? 'Kaydedilenlerden çıkar' : 'Sonra oku'
  const toggle = () => {
    const { url, title, image_url, source, kind } = item
    const others = settings.saved.filter((saved) => saved.url !== url)
    const added = { url, title, image_url, source, kind, saved_at: new Date().toISOString() }
    update({ saved: isSaved ? others : [added, ...others].slice(0, MAX_SAVED) })
  }
  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={`Sonra oku: ${item.title}`}
      title={label}
      onClick={toggle}
      className={cn(
        'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-primary',
        isSaved && 'text-primary',
        className,
      )}
    >
      <Bookmark aria-hidden="true" className={cn('size-4', isSaved && 'fill-current')} />
    </button>
  )
}
