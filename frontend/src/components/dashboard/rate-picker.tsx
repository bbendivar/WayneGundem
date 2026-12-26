import { RateIcon } from '@/components/economy/rate-icon'
import { Toggle } from '@/components/shared/toggle'
import { useSettings } from '@/hooks/use-settings'
import { RATE_OPTIONS } from '@/utils/rates'

/** Ana sayfadaki döviz ve altın bölümünde görünecekler. */
export function RatePicker() {
  const { settings, update } = useSettings()
  return (
    <>
      <p className="mb-3 text-xs text-muted-foreground">
        Ana sayfada görmek istediklerinizi açın. Ekonomi sayfasında hepsi görünür.
      </p>
      <ul className="space-y-1">
        {RATE_OPTIONS.map(({ code, name }) => (
          <li key={code} className="flex items-center gap-3 rounded-xl border bg-card-solid px-3 py-2">
            <RateIcon code={code} />
            <span className="min-w-0 flex-1 text-sm font-medium">{name}</span>
            <Toggle
              label={name}
              checked={settings.rates.includes(code)}
              onChange={(checked) =>
                update({
                  rates: checked
                    ? [...settings.rates, code]
                    : settings.rates.filter((selected) => selected !== code),
                })
              }
            />
          </li>
        ))}
      </ul>
    </>
  )
}
