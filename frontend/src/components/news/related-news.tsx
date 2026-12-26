import { cn } from 'cn'
import { ChevronDown, Layers } from 'lucide-react'
import { useState } from 'react'
import { ExternalLink } from '@/components/shared/external-link'
import type { NewsItem } from '@/types/api'

/** Aynı olayı yazan öteki yayıncılar; düğmeye basınca hepsinin bağlantısı açılır. */
export function RelatedNews({ items = [] }: { items?: NewsItem['related'] }) {
  const [isOpen, setIsOpen] = useState(false)
  if (items.length === 0) return null
  return (
    // Kartın bütününü kaplayan bağlantının üstünde kalır.
    <div className={cn('relative z-10', isOpen && 'w-full')}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 font-semibold text-primary hover:underline"
      >
        <Layers aria-hidden="true" className="size-3" />
        {items.length + 1} kaynak
        <ChevronDown aria-hidden="true" className={cn('size-3 transition-transform', isOpen && 'rotate-180')} />
      </button>
      {isOpen && (
        <ul className="mt-1.5 space-y-1.5 border-l-2 pl-2">
          {items.map(({ title, url, source }) => (
            <li key={url}>
              <ExternalLink href={url} className="text-foreground underline-offset-2 hover:underline">
                <strong>{source.name}:</strong> {title}
              </ExternalLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
