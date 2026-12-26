import { BellRing, Wallet } from 'lucide-react'
import { PriceChart } from '@/components/economy/price-chart'
import { RateAlertEditor } from '@/components/economy/rate-alerts'
import { GoldBars } from '@/components/economy/gold-bars'
import { MetalCards, RatesNote, RateTable } from '@/components/economy/rates'
import { NewsBrowser } from '@/components/news/news-browser'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { useEconomy } from '@/hooks/queries'

function Markets() {
  return (
    <QueryState
      query={useEconomy()}
      skeleton={
        <div className="glass rounded-[1.75rem] p-5">
          <ListSkeleton rows={6} />
        </div>
      }
    >
      {({ data, sources }) => {
        const only = (id: string) => sources.filter((source) => source.id === id)
        return (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Block title="Döviz kurları" icon={Wallet} tone="amber">
              {data.rates.length === 0 ? (
                <EmptyState sources={only('tcmb')}>Kur bilgisi yok.</EmptyState>
              ) : (
                <>
                  <RateTable economy={data} />
                  <RatesNote economy={{ ...data, metals: [] }} />
                </>
              )}
              <SourceFooter sources={only('tcmb')} />
            </Block>
            <Block title="Altın ve gümüş" icon={GoldBars} tone="amber">
              {data.metals.length === 0 ? (
                <EmptyState sources={only('gold_api')}>Fiyat bilgisi yok.</EmptyState>
              ) : (
                <>
                  <MetalCards economy={data} />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Gram fiyatı, ons fiyatı ve TCMB dolar satış kurundan hesaplanır; kuyumcu fiyatı
                    değildir.
                  </p>
                </>
              )}
              <SourceFooter sources={only('gold_api')} />
            </Block>
          </div>
        )
      }}
    </QueryState>
  )
}

export function EconomyPage() {
  return (
    <>
      <PageHeader title="Ekonomi">Döviz, altın ve ekonomi haberleri.</PageHeader>
      <div className="mb-6 space-y-4">
        <Markets />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <PriceChart />
          <Block title="Alarmlar" icon={BellRing} tone="amber">
            <RateAlertEditor />
          </Block>
        </div>
      </div>
      <NewsBrowser title="Ekonomi haberleri" category="economy" />
    </>
  )
}
