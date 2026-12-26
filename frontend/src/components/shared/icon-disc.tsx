import { cn } from 'cn'
import type { LucideIcon } from 'lucide-react'
import { toneStyle, type Tone } from '@/utils/tones'

/** Açık renkli daire içinde süs amaçlı simge. */
export function IconDisc({
  icon: Icon,
  tone,
  className,
}: {
  icon: LucideIcon
  tone: Tone
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      style={toneStyle(tone)}
      className={cn('tone-soft flex size-9 shrink-0 items-center justify-center rounded-full', className)}
    >
      <Icon className="size-[1.05rem]" />
    </span>
  )
}
