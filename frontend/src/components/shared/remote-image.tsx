import { cn } from 'cn'
import { ImageOff } from 'lucide-react'
import { useState } from 'react'

/** Süs amaçlı uzak görsel; yoksa ya da yüklenemezse sade bir yer tutucu gösterir. */
export function RemoteImage({ src, className }: { src: string | null; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'flex items-center justify-center rounded-md bg-secondary text-muted-foreground',
          className,
        )}
      >
        <ImageOff className="size-4 opacity-60" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={cn('rounded-md bg-secondary object-cover', className)}
    />
  )
}
