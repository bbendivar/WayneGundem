import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/services/client'
import type { SourceStatus } from '@/types/api'
import { SourceProblems } from './source-info'

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Yükleniyor" className="space-y-4 py-2">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}

export function GridSkeleton() {
  return (
    <div role="status" aria-label="Yükleniyor" className="card-grid">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="aspect-[92/43] w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

/** `sources` verilirse boşluğun kaynak hatasından doğduğunu ya da doğabileceğini söyler. */
export function EmptyState({
  children,
  sources = [],
}: {
  children: ReactNode
  sources?: SourceStatus[]
}) {
  const hasFailure = sources.some((source) => source.status === 'error')
  // Hiçbir kaynağa ulaşılamadıysa "veri yok" demek yanlış olur.
  const allFailed = hasFailure && sources.every((source) => source.status === 'error')
  if (allFailed) return <p className="py-4 text-sm text-muted-foreground">Veriler şu anda alınamıyor.</p>
  return (
    <p className="py-4 text-sm text-muted-foreground">
      {children}
      {hasFailure && ' Bazı kaynaklara ulaşılamadığı için liste eksik olabilir.'}
    </p>
  )
}

type QueryLike<T> = {
  data: T | undefined
  error: Error | null
  isFetching: boolean
  refetch: () => unknown
}

function RetryButton({ query }: { query: QueryLike<unknown> }) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={query.isFetching}
      onClick={() => void query.refetch()}
    >
      {query.isFetching ? 'Deneniyor…' : 'Yeniden dene'}
    </Button>
  )
}

/** Yükleniyor / hata / veri ayrımını tek yerde yapar. */
export function QueryState<T>({
  query,
  skeleton = <ListSkeleton />,
  children,
}: {
  query: QueryLike<T>
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}) {
  const { data, error } = query
  if (data === undefined && !error) return skeleton
  if (data === undefined) {
    return (
      <div role="alert" className="space-y-3 py-4 text-sm">
        <p className="flex gap-2 font-medium">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span>
            Veriler alınamadı.{' '}
            <span className="font-normal text-muted-foreground">{error?.message}</span>
          </span>
        </p>
        {error instanceof ApiError && <SourceProblems sources={error.sources} />}
        <RetryButton query={query} />
      </div>
    )
  }
  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-secondary px-3 py-2 text-sm"
        >
          <span>Son istek başarısız oldu, önceki veriler gösteriliyor. {error.message}</span>
          <RetryButton query={query} />
        </div>
      )}
      {children(data)}
    </>
  )
}

