import { BellRing, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useEconomy } from '@/hooks/queries'
import { useSettings, type RateAlert } from '@/hooks/use-settings'
import { formatMoney } from '@/utils/format'
import { RATE_OPTIONS, rateName, rateValue } from '@/utils/rates'

const MAX_ALERTS = 20
const POLL_MS = 5 * 60_000

const keyOf = ({ code, direction, value }: RateAlert) => `${code}:${direction}:${value}`
const textOf = ({ code, direction, value }: RateAlert) =>
  `${rateName(code)} ${formatMoney(value, 'TRY')} ${direction === 'above' ? 'üstüne çıkınca' : 'altına inince'}`

/** Alarm ekleme ve kurulu alarmlar. */
export function RateAlertEditor() {
  const { settings, update } = useSettings()
  const { alerts } = settings
  const [code, setCode] = useState('XAU')
  const [direction, setDirection] = useState<RateAlert['direction']>('above')
  const [value, setValue] = useState('')
  const amount = Number(value)
  const isValid = value !== '' && Number.isFinite(amount) && amount > 0 && alerts.length < MAX_ALERTS

  return (
    <section aria-label="Kur alarmı">
      <h4 className="mb-1 text-sm font-semibold">Kur alarmı</h4>
      <p className="mb-2 text-xs text-muted-foreground">
        Fiyat sınırı geçince site açıkken her sayfanın üstünde görünür.
      </p>
      <form
        className="grid grid-cols-2 gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!isValid) return
          const alert = { code, direction, value: amount }
          if (!alerts.some((other) => keyOf(other) === keyOf(alert))) update({ alerts: [...alerts, alert] })
          setValue('')
        }}
      >
        <div className="[&>div]:w-full">
          <NativeSelect aria-label="Alarm kuru" value={code} onChange={(event) => setCode(event.target.value)}>
            {RATE_OPTIONS.map((option) => (
              <NativeSelectOption key={option.code} value={option.code}>
                {option.code === 'JPY' ? `100 ${option.name}` : option.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="[&>div]:w-full">
          <NativeSelect
            aria-label="Alarm yönü"
            value={direction}
            onChange={(event) => setDirection(event.target.value === 'below' ? 'below' : 'above')}
          >
            <NativeSelectOption value="above">Üstünde</NativeSelectOption>
            <NativeSelectOption value="below">Altında</NativeSelectOption>
          </NativeSelect>
        </div>
        <Input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          aria-label="Alarm fiyatı (TL)"
          placeholder="6200"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={!isValid}>
          Alarm kur
        </Button>
      </form>
      {alerts.length > 0 && (
        <ul className="mt-2 space-y-1">
          {alerts.map((alert) => (
            <li key={keyOf(alert)} className="flex items-center gap-2 rounded-xl border bg-card-solid py-1 pr-1 pl-3 text-sm">
              <span className="min-w-0 flex-1">{textOf(alert)}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${textOf(alert)}: alarmı sil`}
                title="Alarmı sil"
                onClick={() => update({ alerts: alerts.filter((other) => keyOf(other) !== keyOf(alert)) })}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Sınırı geçen alarmlar; her sayfanın üstünde durur. */
export function RateAlertBanner() {
  const { settings, update } = useSettings()
  const { alerts } = settings
  const economy = useEconomy({ enabled: alerts.length > 0, refetchInterval: POLL_MS }).data?.data
  const reached = alerts.flatMap((alert) => {
    const value = economy ? rateValue(economy, alert.code) : null
    if (value === null) return []
    return (alert.direction === 'above' ? value >= alert.value : value <= alert.value) ? [{ alert, value }] : []
  })
  if (reached.length === 0) return null
  return (
    <ul role="status" aria-label="Kur alarmları" className="mb-4 space-y-2">
      {reached.map(({ alert, value }) => (
        <li key={keyOf(alert)} className="glass flex items-center gap-3 rounded-2xl py-2 pr-2 pl-4 text-sm">
          <BellRing aria-hidden="true" className="size-4 shrink-0 text-warning" />
          <span className="min-w-0 flex-1">
            <strong>{rateName(alert.code)} {formatMoney(value, 'TRY')}</strong>, {formatMoney(alert.value, 'TRY')}{' '}
            sınırının {alert.direction === 'above' ? 'üstünde' : 'altında'}.
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update({ alerts: alerts.filter((other) => keyOf(other) !== keyOf(alert)) })}
          >
            Tamam, sil
          </Button>
        </li>
      ))}
    </ul>
  )
}
