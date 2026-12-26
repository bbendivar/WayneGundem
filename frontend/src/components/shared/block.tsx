import { cn } from 'cn'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Tone } from '@/utils/tones'
import { IconDisc } from './icon-disc'

type BlockProps = {
  title: string
  description?: string
  icon?: LucideIcon
  tone?: Tone
  more?: { to: string; label: string }
  /** Başlığın sağındaki ek düğme. */
  action?: ReactNode
  /** Başlık satırı gizlenir; `action` üzerine gelince köşede belirir. */
  hideHeader?: boolean
  className?: string
  children: ReactNode
}

export function Block({ title, description, icon, tone = 'blue', more, action, hideHeader = false, className, children }: BlockProps) {
  return (
    <section aria-label={title} className={cn('glass group/block relative min-w-0 rounded-[1.75rem] p-4', !hideHeader && 'sm:p-5', className)}>
      {hideHeader ? (
        // Dokunmatik ekranda üzerine gelinemez; ayarlar Özelleştir listesinden açılır.
        <div className="absolute -top-2 -right-1 z-20 rounded-full border bg-card-solid opacity-0 group-hover/block:opacity-100 focus-within:opacity-100 pointer-coarse:hidden">
          {action}
        </div>
      ) : (
        <div className="mb-3 flex items-center gap-3">
          {icon && <IconDisc icon={icon} tone={tone} />}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-tight font-bold tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {more && (
            <Link
              to={more.to}
              aria-label={`${title}: ${more.label}`}
              className="flex shrink-0 items-center gap-1 rounded-full text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              {more.label}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
