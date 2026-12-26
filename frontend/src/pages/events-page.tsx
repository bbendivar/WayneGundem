import { Palette, Ticket } from 'lucide-react'
import { HappeningList } from '@/components/events/happening-list'
import { NewsRows } from '@/components/news/news-rows'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { TabLinks } from '@/components/shared/tab-links'
import { useFeed, useHappenings } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import type { Happening } from '@/types/api'

const ISTANBUL_CULTURE = 'https://kultur.istanbul/feed/'

const TABS: { id: string; label: string; accepts: (item: Happening) => boolean }[] = [
  { id: 'hepsi', label: 'Hepsi', accepts: () => true },
  { id: 'turkiye', label: 'Türkiye’de', accepts: ({ city }) => city !== null },
  { id: 'cevrimici', label: 'Çevrim içi', accepts: ({ online }) => online },
]

function Dated() {
  const { text } = useUrlFilters()
  const tab = TABS.find(({ id }) => id === text('yer')) ?? TABS[0]
  return (
    <Block title="Tarihi belli olanlar" icon={Ticket} tone="violet">
      <TabLinks
        label="Etkinlik yeri"
        tabs={TABS.map(({ id, label }) => ({ label, to: `/etkinlikler?yer=${id}`, active: id === tab.id }))}
      />
      <QueryState query={useHappenings()}>
        {({ data, sources }) => {
          const items = data.items.filter(tab.accepts)
          return (
            <>
              {items.length === 0 ? (
                <EmptyState sources={sources}>Şu anda bu seçime uyan etkinlik yok.</EmptyState>
              ) : (
                <HappeningList items={items} />
              )}
              <SourceFooter sources={sources} />
            </>
          )
        }}
      </QueryState>
    </Block>
  )
}

function Istanbul() {
  return (
    <Block
      title="İstanbul’da kültür sanat"
      description="Kültür AŞ’nin duyuruları; haftalık programlar burada yayımlanır."
      icon={Palette}
      tone="orange"
    >
      <QueryState query={useFeed(ISTANBUL_CULTURE)}>
        {({ data, sources }) => (
          <>
            {data.items.length === 0 ? (
              <EmptyState>Şu anda duyuru yok.</EmptyState>
            ) : (
              <NewsRows items={data.items.map((item) => ({ ...item, language: data.language, feed: data.title }))} />
            )}
            <SourceFooter sources={sources} />
          </>
        )}
      </QueryState>
    </Block>
  )
}

export function EventsPage() {
  return (
    <>
      <PageHeader title="Etkinlikler">
        Teknoloji konferansları, İzmir’in kültür sanat takvimi ve İstanbul’dan duyurular.
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Dated />
        <Istanbul />
      </div>
    </>
  )
}
