import { cn } from 'cn'
import { Block } from '@/components/shared/block'
import { ExternalLink } from '@/components/shared/external-link'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { useProviders } from '@/hooks/queries'
import type { Provider } from '@/types/api'
import { formatClock } from '@/utils/format'

const STATUS: Record<Provider['status'], { label: string; className: string }> = {
  ok: { label: 'Çalışıyor', className: 'text-success' },
  stale: { label: 'Eski veri', className: 'text-warning' },
  error: { label: 'Hata', className: 'text-destructive' },
  unknown: { label: 'Henüz denenmedi', className: 'text-muted-foreground' },
}

function ProviderRow({ provider }: { provider: Provider }) {
  const status = STATUS[provider.status]
  const minutes = Math.max(1, Math.round(provider.ttl_seconds / 60))
  return (
    <li className="py-2.5 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 font-medium break-words">
          <ExternalLink href={provider.url} className="underline-offset-2 hover:underline">
            {provider.name}
          </ExternalLink>
        </h3>
        <span className={cn('shrink-0 text-xs font-medium', status.className)}>
          {status.label}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Son başarılı:{' '}
        {provider.last_success_at ? formatClock(provider.last_success_at) : 'yok'}
        {provider.last_attempt_at && ` · Son deneme: ${formatClock(provider.last_attempt_at)}`}
        {` · Önbellek: ${minutes} dk`}
      </p>
      {provider.last_error && (
        <p className="text-xs break-words text-destructive">Son hata: {provider.last_error}</p>
      )}
    </li>
  )
}

export function SourcesPage() {
  return (
    <>
      <PageHeader title="Kaynak durumu">
        İçeriğin alındığı kaynaklar ve son erişim sonuçları.
      </PageHeader>
      <Block title="Kaynaklar">
        <QueryState query={useProviders()} skeleton={<ListSkeleton rows={8} />}>
          {({ data }) =>
            data.providers.length === 0 ? (
              <EmptyState>Tanımlı kaynak yok.</EmptyState>
            ) : (
              <ul className="divide-y">
                {data.providers.map((provider) => (
                  <ProviderRow key={provider.id} provider={provider} />
                ))}
              </ul>
            )
          }
        </QueryState>
      </Block>
    </>
  )
}
