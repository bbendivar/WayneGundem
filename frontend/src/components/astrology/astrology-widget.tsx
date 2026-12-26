import { useSettings } from '@/hooks/use-settings'
import { ELEMENT_TONES, SIGNS } from '@/utils/signs'
import { toneStyle } from '@/utils/tones'
import { DayReading } from './readings'
import { SignPicker } from './sign-picker'

export function AstrologyWidget() {
  const { sign: id } = useSettings().settings
  const sign = SIGNS.find((other) => other.id === id)
  if (!sign) return <SignPicker />
  return (
    <div className="flex gap-4">
      <div className="shrink-0 text-center">
        <span
          aria-hidden="true"
          style={toneStyle(ELEMENT_TONES[sign.element])}
          className="tone-soft flex size-14 items-center justify-center rounded-full"
        >
          <sign.icon className="size-7" />
        </span>
        <p className="mt-1.5 text-sm font-bold">{sign.name}</p>
      </div>
      <div className="min-w-0 flex-1">
        <DayReading sign={sign.id} now={new Date()} />
      </div>
    </div>
  )
}
