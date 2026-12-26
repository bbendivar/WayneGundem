import { Droplets, Umbrella, Wind } from 'lucide-react'
import { SourceFooter } from '@/components/shared/source-info'
import { ListSkeleton, QueryState } from '@/components/shared/states'
import { useWeather } from '@/hooks/queries'
import { useSettings, type Settings } from '@/hooks/use-settings'
import { formatNumber, formatShortWeekday } from '@/utils/format'
import { describeWeather } from '@/utils/weather'
import { PlacePicker } from './place-picker'

const degrees = (value: number) => `${formatNumber(Math.round(value), 0)}°`

function Forecast({ place }: { place: NonNullable<Settings['place']> }) {
  return (
    <QueryState query={useWeather(place.latitude, place.longitude)} skeleton={<ListSkeleton rows={2} />}>
      {({ data, sources }) => {
        const now = describeWeather(data.code, data.is_day)
        return (
          <>
            <div className="flex items-center gap-4">
              <now.icon aria-hidden="true" className="size-12 shrink-0 text-primary" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="truncate text-sm text-muted-foreground">{place.name}</p>
                <p className="font-heading text-3xl leading-tight font-bold">{degrees(data.temperature)}</p>
                <p className="text-sm">
                  {now.label}, hissedilen {degrees(data.feels_like)}
                </p>
              </div>
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Droplets aria-hidden="true" className="size-3.5" />
                Nem %{data.humidity}
              </span>
              <span className="flex items-center gap-1">
                <Wind aria-hidden="true" className="size-3.5" />
                Rüzgâr {formatNumber(Math.round(data.wind_kmh), 0)} km/sa
              </span>
            </p>
            <ul className="mt-3 grid grid-cols-4 gap-1 border-t pt-3 text-center text-xs">
              {data.days.slice(0, 4).map((day, index) => {
                const { label, icon: Icon } = describeWeather(day.code)
                return (
                  <li key={day.date}>
                    <p className="font-medium">{index === 0 ? 'Bugün' : formatShortWeekday(day.date)}</p>
                    <Icon aria-hidden="true" className="mx-auto my-1 size-5 text-primary" />
                    <span className="sr-only">{label}, </span>
                    <p className="tabular-nums">
                      <strong>{degrees(day.max)}</strong>{' '}
                      <span className="text-muted-foreground">{degrees(day.min)}</span>
                    </p>
                    {day.rain_percent !== null && (
                      <p className="flex items-center justify-center gap-0.5 text-muted-foreground">
                        <Umbrella aria-hidden="true" className="size-3" />
                        <span className="sr-only">Yağış ihtimali </span>%{day.rain_percent}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
            <SourceFooter sources={sources} />
          </>
        )
      }}
    </QueryState>
  )
}

export function WeatherBox() {
  const { place } = useSettings().settings
  return place ? <Forecast place={place} /> : <PlacePicker />
}
