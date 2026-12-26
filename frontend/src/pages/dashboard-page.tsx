import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CustomizePanel } from '@/components/dashboard/customize-panel'
import { WidgetBlock } from '@/components/dashboard/widget-block'
import { WidgetGrid } from '@/components/dashboard/widget-grid'
import { PageHeader } from '@/components/shared/page-header'
import { SourceProblems } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { useDashboard } from '@/hooks/queries'
import { useLayouts } from '@/hooks/use-layouts'
import { useSettings } from '@/hooks/use-settings'
import type { Dashboard, SourceStatus } from '@/types/api'
import { displayOf } from '@/utils/display'
import { formatClock, formatToday } from '@/utils/format'
import { LAYOUTS } from '@/utils/layouts'
import { failedOf } from '@/utils/sources'
import { categoryOf, type Widget } from '@/utils/widgets'

const anchorOf = (id: string) => `bolum-${id}`

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="glass rounded-[1.75rem] p-5">
          <ListSkeleton />
        </div>
      ))}
    </div>
  )
}

type DashboardBlocksProps = {
  widgets: Widget[]
  data: Dashboard
  sources: SourceStatus[]
  editing: string | undefined
  onEdit: (id: string) => void
}

function DashboardBlocks({ widgets, data, sources, editing, onEdit }: DashboardBlocksProps) {
  const failed = failedOf(sources)
  const shown = widgets.filter((widget) => widget.visible)
  const { hiddenCategories } = useSettings().settings
  const visible = shown.filter(({ id, into }) => {
    const category = categoryOf(id)
    return !into && !(category && hiddenCategories.includes(category))
  })
  const feedsOf = (id: string) => {
    const category = categoryOf(id)
    return category ? shown.filter(({ into }) => into === category) : []
  }
  return (
    <>
      {failed.length > 0 && (
        <div className="glass mb-4 rounded-2xl px-4 py-3">
          <SourceProblems sources={failed} />
        </div>
      )}
      {visible.length === 0 && (
        <div className="glass rounded-[1.75rem] px-5 py-3">
          <EmptyState>Bütün bölümler gizli. “Özelleştir” ile istediklerinizi açabilirsiniz.</EmptyState>
        </div>
      )}
      <WidgetGrid items={visible} widthOf={(widget) => displayOf(widget).width}>
        {(widget) => (
          <div id={anchorOf(widget.id)} className="scroll-mt-28 scroll-mb-4">
            <WidgetBlock
              widget={widget}
              data={data}
              sources={sources}
              feeds={feedsOf(widget.id)}
              isEditing={editing === widget.id}
              onEdit={() => onEdit(widget.id)}
            />
          </div>
        )}
      </WidgetGrid>
    </>
  )
}

function RefreshPill({ query }: { query: ReturnType<typeof useDashboard> }) {
  const times = (query.data?.sources ?? []).flatMap(({ fetched_at }) => fetched_at ?? [])
  const latest = times.sort((a, b) => Date.parse(b) - Date.parse(a))[0]
  return (
    <button
      type="button"
      disabled={query.isFetching}
      onClick={() => void query.refetch()}
      className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <RefreshCw
        aria-hidden="true"
        className={query.isFetching ? 'size-4 animate-spin text-primary' : 'size-4 text-primary'}
      />
      {query.isFetching ? 'Yenileniyor…' : latest ? `Son güncelleme ${formatClock(latest)}` : 'Yenile'}
    </button>
  )
}

export function DashboardPage() {
  const query = useDashboard()
  const { active, widgets, setWidgets, setActive, reset } = useLayouts()
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [editing, setEditing] = useState<string>()

  // Ayarı açılan bölüm, değişiklikler görülsün diye ekrana getirilir.
  useEffect(() => {
    if (editing) document.getElementById(anchorOf(editing))?.scrollIntoView?.({ block: 'nearest' })
  }, [editing])

  return (
    // Panel sol menüden geniştir; açıkken içerik, bölümler altında kalmasın diye kayar.
    <div className={isPanelOpen ? 'lg:pl-24' : undefined}>
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <PageHeader title="Bugün" eyebrow={formatToday()}>
          Türkiye ve dünyadan son haberler, kurlar ve maçlar.
        </PageHeader>
        <div className="mb-4 flex flex-wrap gap-2">
          <CustomizePanel
            widgets={widgets}
            onChange={setWidgets}
            layout={LAYOUTS.find(({ id }) => id === active)?.label ?? ''}
            onReset={reset}
            isOpen={isPanelOpen}
            onOpenChange={(isOpen) => {
              setIsPanelOpen(isOpen)
              setEditing(undefined)
            }}
            editing={editing}
            onEdit={setEditing}
          />
          <RefreshPill query={query} />
        </div>
      </div>
      <div role="group" aria-label="Düzen" className="mb-4 flex gap-1 overflow-x-auto">
        {LAYOUTS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            onClick={() => {
              setActive(id)
              setEditing(undefined)
            }}
            className="shrink-0 rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {label}
          </button>
        ))}
      </div>
      <QueryState query={query} skeleton={<DashboardSkeleton />}>
        {({ data, sources }) => 
          <DashboardBlocks
            widgets={widgets}
            data={data}
            sources={sources}
            editing={editing}
            onEdit={(id) => {
              setEditing(id)
              setIsPanelOpen(true)
            }}
          />
        }
      </QueryState>
    </div>
  )
}
