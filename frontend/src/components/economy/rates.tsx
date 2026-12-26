import { cn } from 'cn'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Economy } from '@/types/api'
import { RateIcon } from './rate-icon'
import { Sparkline } from './sparkline'
import { formatClock, formatDay, formatMoney, formatNumber, formatShortDay } from '@/utils/format'

function Change({ value }: { value: number }) {
  const Icon = value > 0 ? ArrowUp : ArrowDown
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums',
        value > 0 ? 'text-success' : value < 0 ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {value !== 0 && <Icon aria-hidden="true" className="size-3" />}
      <span className="sr-only">{value > 0 ? 'Arttı' : value < 0 ? 'Azaldı' : 'Değişmedi'}: </span>%
      {formatNumber(Math.abs(value))}
    </span>
  )
}

/** Yalnızca simge ve fiyat; ad, ekran okuyucuya ve üzerine gelince görünür. */
export function RateChips({ economy }: { economy: Economy }) {
  const chip = (code: string, name: string, price: string) => (
    <li key={code} title={name} className="flex items-center gap-2">
      <RateIcon code={code} className="size-7" />
      <span className="sr-only">{name}</span>
      <span className="font-heading font-bold tabular-nums">{price}</span>
    </li>
  )
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
      {economy.metals.map(({ id, name, try_per_gram }) =>
        chip(id, `${name} (onstan hesaplanır)`, try_per_gram === null ? 'Hesaplanamadı' : formatMoney(try_per_gram, 'TRY')),
      )}
      {economy.rates.map(({ code, name, unit, selling }) =>
        chip(code, unit > 1 ? `${unit} ${name}` : name, formatMoney(selling, 'TRY')),
      )}
    </ul>
  )
}

/** Ana sayfa için simgeli kısa liste. */
export function RateList({ economy, withChart = false }: { economy: Economy; withChart?: boolean }) {
  const row = (code: string, name: string, price: string, extra?: ReactNode) => (
    <li key={code} className="flex items-center gap-3 py-1.5">
      <RateIcon code={code} />
      <span className={cn('min-w-0 flex-1 text-sm font-medium', withChart ? 'leading-tight' : 'truncate')}>{name}</span>
      {withChart && <Sparkline code={code} />}
      {extra}
      <span className="font-heading text-lg font-bold tabular-nums">{price}</span>
    </li>
  )
  return (
    <ul>
      {economy.metals.map(({ id, name, try_per_gram }) =>
        row(id, name, try_per_gram === null ? 'Hesaplanamadı' : formatMoney(try_per_gram, 'TRY')),
      )}
      {economy.rates.map(({ code, name, unit, selling, change_percent }) =>
        row(
          code,
          unit > 1 ? `${unit} ${name}` : name,
          formatMoney(selling, 'TRY'),
          change_percent !== null && <Change value={change_percent} />,
        ),
      )}
    </ul>
  )
}

/** Kısa listenin tek satırlık açıklaması. */
export function RateListNote({ economy }: { economy: Economy }) {
  const parts = [
    economy.rates.length > 0 && economy.rates_date && `TCMB satış, ${formatShortDay(economy.rates_date)}`,
    economy.metals.length > 0 && 'Gram fiyatı onstan hesaplanır, kuyumcu fiyatı değildir',
  ].filter(Boolean)
  return <p className="mt-1.5 text-xs text-muted-foreground">{parts.join(' · ')}</p>
}

export function RatesNote({ economy }: { economy: Economy }) {
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      {economy.rates_date && (
        <>
          TCMB satış kuru, {formatDay(economy.rates_date)} bülteni.
          {economy.previous_date && ` Değişim ${formatShortDay(economy.previous_date)} bültenine göre.`}{' '}
        </>
      )}
      {economy.metals.length > 0 &&
        'Altın ve gümüş ons fiyatından hesaplanır; kuyumcu fiyatı değildir.'}
    </p>
  )
}

export function RateTable({ economy }: { economy: Economy }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">TCMB döviz kurları</caption>
      <thead className="text-xs text-muted-foreground">
        <tr className="border-b">
          <th scope="col" className="pb-2 text-left font-medium">Döviz</th>
          <th scope="col" className="pb-2 text-right font-medium">Alış</th>
          <th scope="col" className="pb-2 text-right font-medium">Satış</th>
          <th scope="col" className="pb-2 text-right font-medium">Değişim</th>
        </tr>
      </thead>
      <tbody>
        {economy.rates.map((rate) => (
          <tr key={rate.code} className="border-b last:border-0">
            <th scope="row" className="py-2.5 pr-2 text-left font-semibold">
              {rate.unit > 1 && `${rate.unit} `}
              {rate.code}
              <span className="block text-xs font-normal text-muted-foreground">{rate.name}</span>
            </th>
            <td className="text-right tabular-nums">{formatNumber(rate.buying, 4)}</td>
            <td className="text-right font-semibold tabular-nums">{formatNumber(rate.selling, 4)}</td>
            <td className="text-right">
              {rate.change_percent === null ? '–' : <Change value={rate.change_percent} />}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function MetalCards({ economy }: { economy: Economy }) {
  return (
    <ul className="grid gap-3">
      {economy.metals.map((metal) => (
        <li key={metal.id} className="rounded-2xl bg-secondary p-4">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <RateIcon code={metal.id} />
            {metal.name}
          </h3>
          <p className="font-heading text-2xl font-bold tabular-nums">
            {metal.try_per_gram === null ? 'Hesaplanamadı' : formatMoney(metal.try_per_gram, 'TRY')}
          </p>
          <p className="text-xs text-muted-foreground">
            Ons {formatMoney(metal.usd_per_ounce, 'USD')} · {formatClock(metal.updated_at)}
          </p>
        </li>
      ))}
    </ul>
  )
}
