import { cn } from 'cn'
import { LineChart } from 'lucide-react'
import { useState } from 'react'
import { Block } from '@/components/shared/block'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, QueryState } from '@/components/shared/states'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { useHistory } from '@/hooks/queries'
import type { PricePoint } from '@/types/api'
import { scale } from '@/utils/chart'
import { formatDay, formatMoney, formatNumber, formatShortDay } from '@/utils/format'
import { RATE_OPTIONS, rateName } from '@/utils/rates'

const PERIODS = [
  { days: 30, label: '1 ay' },
  { days: 90, label: '3 ay' },
  { days: 365, label: '1 yıl' },
]
const lira = (value: number) => formatMoney(value, 'TRY')

function Plot({ points, name }: { points: PricePoint[]; name: string }) {
  const [active, setActive] = useState<number>()
  const { min, max, spots, path } = scale(points)
  const last = points.length - 1
  const shown = active ?? last
  const clamp = (index: number) => Math.min(Math.max(index, 0), last)
  const { x, y } = spots[shown]

  return (
    <div className="flex gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${name} grafiği, ok tuşlarıyla gün seçin`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={shown}
        aria-valuetext={`${formatDay(points[shown].date)}: ${lira(points[shown].value)}`}
        className="relative h-48 min-w-0 flex-1 touch-pan-y border-b"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          setActive(clamp(Math.round(((event.clientX - box.left) / box.width) * last)))
        }}
        onPointerLeave={() => setActive(undefined)}
        onBlur={() => setActive(undefined)}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1, Home: -last, End: last }[event.key]
          if (step === undefined) return
          event.preventDefault()
          setActive(clamp(shown + step))
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible text-primary"
        >
          {[6, 50, 94].map((line) => (
            <path key={line} d={`M0 ${line}H100`} className="stroke-border" vectorEffect="non-scaling-stroke" />
          ))}
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {active !== undefined && (
          <span aria-hidden="true" style={{ left: `${x}%` }} className="absolute inset-y-0 w-px bg-input" />
        )}
        <span
          aria-hidden="true"
          style={{ left: `${x}%`, top: `${y}%` }}
          className="absolute size-2.5 -translate-1/2 rounded-full bg-primary ring-2 ring-card-solid"
        />
        {active !== undefined && (
          <div
            aria-hidden="true"
            style={{ left: `${x}%` }}
            className={cn(
              'pointer-events-none absolute -top-2 z-10 rounded-lg border bg-card-solid px-2.5 py-1.5 text-xs whitespace-nowrap shadow-sm',
              x > 50 ? '-translate-x-[calc(100%+0.5rem)]' : 'translate-x-2',
            )}
          >
            <span className="block font-heading text-sm font-bold tabular-nums">{lira(points[shown].value)}</span>
            <span className="text-muted-foreground">{formatDay(points[shown].date)}</span>
          </div>
        )}
      </div>
      <div aria-hidden="true" className="relative w-20 text-xs text-muted-foreground tabular-nums">
        <span className="absolute top-[6%] -translate-y-1/2">{lira(max)}</span>
        <span className="absolute top-[50%] -translate-y-1/2">{lira((min + max) / 2)}</span>
        <span className="absolute top-[94%] -translate-y-1/2">{lira(min)}</span>
      </div>
    </div>
  )
}

/** Seçilen kurun ya da madenin günlük geçmişi. */
export function PriceChart() {
  const [code, setCode] = useState('XAU')
  const [days, setDays] = useState(90)
  const [isTableOpen, setIsTableOpen] = useState(false)
  const query = useHistory(code, days)
  const name = rateName(code)
  return (
    <Block title="Fiyat grafiği" icon={LineChart} tone="blue">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <NativeSelect aria-label="Grafikteki fiyat" size="sm" value={code} onChange={(event) => setCode(event.target.value)}>
          {RATE_OPTIONS.map((option) => (
            <NativeSelectOption key={option.code} value={option.code}>
              {option.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <div role="group" aria-label="Süre" className="flex gap-1">
          {PERIODS.map((period) => (
            <button
              key={period.days}
              type="button"
              aria-pressed={days === period.days}
              onClick={() => setDays(period.days)}
              className="rounded-full px-3 py-1 text-sm font-medium text-muted-foreground hover:bg-accent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>
      <QueryState query={query} skeleton={<Skeleton className="h-48 w-full" />}>
        {({ data: { items }, sources }) => {
          if (items.length < 2) return <EmptyState sources={sources}>Bu dönem için geçmiş yok.</EmptyState>
          const first = items[0]
          const last = items[items.length - 1]
          const change = (last.value / first.value - 1) * 100
          return (
            <>
              <Plot key={`${code}-${days}`} points={items} name={name} />
              <div aria-hidden="true" className="mt-1 mr-23 flex justify-between text-xs text-muted-foreground">
                <span>{formatShortDay(first.date)}</span>
                <span>{formatShortDay(last.date)}</span>
              </div>
              <p className="mt-3 text-sm">
                {code === 'JPY' && '100 '}
                {name}, {formatDay(first.date)} tarihinden bu yana{' '}
                <strong>
                  %{formatNumber(Math.abs(change))} {change > 0 ? 'arttı' : change < 0 ? 'azaldı' : 'değişmedi'}
                </strong>
                .
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Merkez bankalarının günlük referans fiyatıdır; yukarıdaki anlık fiyattan farklı olabilir.
              </p>
              <details className="mt-2 text-sm" onToggle={(event) => setIsTableOpen(event.currentTarget.open)}>
                <summary className="cursor-pointer text-primary">Tablo olarak göster</summary>
                {isTableOpen && (
                  <div className="mt-2 max-h-64 overflow-y-auto">
                    <table className="w-full">
                      <thead className="text-xs text-muted-foreground">
                        <tr>
                          <th scope="col" className="text-left font-medium">Gün</th>
                          <th scope="col" className="text-right font-medium">Fiyat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.toReversed().map(({ date, value }) => (
                          <tr key={date} className="border-t">
                            <th scope="row" className="py-1 text-left font-normal">{formatDay(date)}</th>
                            <td className="text-right tabular-nums">{lira(value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </details>
              <SourceFooter sources={sources} />
            </>
          )
        }}
      </QueryState>
    </Block>
  )
}
