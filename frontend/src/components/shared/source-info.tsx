import { CircleAlert, Clock } from 'lucide-react'
import { useContext } from 'react'
import { SourceLineContext } from '@/hooks/source-line'
import type { SourceStatus } from '@/types/api'
import { formatClock } from '@/utils/format'
import { failedOf, isStale } from '@/utils/sources'
import { ExternalLink } from './external-link'

/** Ulaşılamayan ve eski veri sunan kaynakları görünür biçimde bildirir. */
export function SourceProblems({ sources }: { sources: SourceStatus[] }) {
  const failed = failedOf(sources)
  const stale = sources.filter(isStale)
  if (failed.length === 0 && stale.length === 0) return null
  return (
    <div className="space-y-1 text-xs">
      {failed.length > 0 && (
        <p className="flex gap-1.5 text-destructive">
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span className="min-w-0 break-words">
            Ulaşılamayan kaynaklar:{' '}
            {failed
              .map((source) =>
                source.message ? `${source.name} (${source.message})` : source.name,
              )
              .join(', ')}
          </span>
        </p>
      )}
      {stale.length > 0 && (
        <p className="flex gap-1.5 text-warning">
          <Clock aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span className="min-w-0 break-words">
            Güncellenemedi, eski veri gösteriliyor:{' '}
            {stale
              .map((source) =>
                source.fetched_at
                  ? `${source.name} (${formatClock(source.fetched_at)})`
                  : source.name,
              )
              .join(', ')}
          </span>
        </p>
      )}
    </div>
  )
}

function updatedText(sources: SourceStatus[]) {
  const times = sources
    .flatMap((source) => (source.fetched_at ? [source.fetched_at] : []))
    .sort((a, b) => Date.parse(a) - Date.parse(b))
  if (times.length === 0) return null
  const oldest = formatClock(times[0])
  const newest = formatClock(times[times.length - 1])
  return oldest === newest ? oldest : `${oldest} – ${newest}`
}

/** Blok altı: kaynak adları, güncellenme zamanı ve varsa sorunlar. */
export function SourceFooter({ sources }: { sources: SourceStatus[] }) {
  const isLineVisible = useContext(SourceLineContext)
  if (sources.length === 0) return null
  if (!isLineVisible) return <SourceProblems sources={sources} />
  const working = sources.filter((source) => source.status !== 'error')
  const updated = updatedText(working)
  return (
    <footer className="mt-3 space-y-1.5">
      <SourceProblems sources={sources} />
      {working.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Kaynak:{' '}
          {working.map((source, index) => (
            <span key={source.id}>
              {index > 0 && ', '}
              <ExternalLink href={source.url} className="underline-offset-2 hover:underline">
                {source.name}
              </ExternalLink>
            </span>
          ))}
          {updated && <> · güncellendi {updated}</>}
        </p>
      )}
    </footer>
  )
}
