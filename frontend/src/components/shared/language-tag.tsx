import { Badge } from '@/components/ui/badge'

/** İngilizce içeriği işaretler; Türkçe için hiçbir şey göstermez. */
export function LanguageTag({ language }: { language: string | null }) {
  if (!language?.toLowerCase().startsWith('en')) return null
  return (
    <Badge
      variant="secondary"
      className="rounded border-current/50 bg-transparent px-1 py-0 text-[0.6875rem] text-inherit"
    >
      <span aria-hidden="true">EN</span>
      <span className="sr-only">İngilizce</span>
    </Badge>
  )
}
