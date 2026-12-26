import { cn } from 'cn'
import { LanguageTag } from '@/components/shared/language-tag'
import { formatDateTime, formatRelative } from '@/utils/format'

type NewsMetaProps = {
  item: { language: string | null; published_at: string | null; source?: { name: string } }
  className?: string
}

export function NewsMeta({ item, className }: NewsMetaProps) {
  return (
    <p className={cn('flex flex-wrap items-center gap-x-1.5 text-xs', className)}>
      <LanguageTag language={item.language} />
      {item.source && <span className="font-medium">{item.source.name}</span>}
      {item.published_at && (
        <>
          {item.source && <span aria-hidden="true">·</span>}
          <time dateTime={item.published_at} title={formatDateTime(item.published_at)}>
            {formatRelative(item.published_at)}
          </time>
        </>
      )}
    </p>
  )
}
