import { cn } from 'cn'
import { useSettings } from '@/hooks/use-settings'
import { ELEMENT_TONES, SIGNS } from '@/utils/signs'
import { toneStyle } from '@/utils/tones'

/** On iki burç; seçim ayarlara kaydedilir, sayfa ve ana sayfa kutusu birlikte değişir. */
export function SignPicker({ dates = false }: { dates?: boolean }) {
  const { settings, update } = useSettings()
  return (
    <fieldset className="@container">
      <legend className="mb-2 text-sm font-semibold">Burcunuz</legend>
      <div className={cn('grid grid-cols-3 gap-2 @md:grid-cols-4', dates && '@3xl:grid-cols-6')}>
        {SIGNS.map(({ id, name, icon: Icon, element, dates: range }) => (
          <label
            key={id}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border bg-card-solid px-1 py-2.5 text-center text-sm font-semibold hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={dates ? 'burc-sayfa' : 'burc'}
              checked={settings.sign === id}
              onChange={() => update({ sign: id })}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              style={toneStyle(ELEMENT_TONES[element])}
              className="tone-soft flex size-10 items-center justify-center rounded-full"
            >
              <Icon className="size-5" />
            </span>
            {name}
            {dates && <span className="text-[0.6875rem] leading-tight font-normal text-muted-foreground">{range}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
