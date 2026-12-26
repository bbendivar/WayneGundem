import { Activity } from 'lucide-react'
import { useState } from 'react'
import { MagnitudeSlider } from '@/components/quakes/magnitude-slider'
import { QuakeList } from '@/components/quakes/quake-list'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { useEarthquakes } from '@/hooks/queries'

export function QuakesPage() {
  const [magnitude, setMagnitude] = useState(2)
  const query = useEarthquakes({ pollMs: 2 * 60_000 })
  return (
    <>
      <PageHeader title="Depremler">
        AFAD’ın son üç günlük kayıtları, 2,0 ve üzeri. İlk değerler sonradan düzeltilebilir.
      </PageHeader>
      <div className="mb-4 max-w-sm">
        <MagnitudeSlider value={magnitude} onChange={setMagnitude} />
      </div>
      <QueryState query={query}>
        {({ data, sources }) => {
          const items = data.items.filter((quake) => quake.magnitude >= magnitude)
          return (
            <Block title={`${items.length} deprem`} icon={Activity} tone="orange">
              {items.length === 0 ? (
                <EmptyState sources={sources}>Bu büyüklükte deprem yok.</EmptyState>
              ) : (
                <div className="@container">
                  <div className="list-columns">
                    <QuakeList items={items} />
                  </div>
                </div>
              )}
              <SourceFooter sources={sources} />
            </Block>
          )
        }}
      </QueryState>
    </>
  )
}
