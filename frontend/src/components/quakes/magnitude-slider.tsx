import { formatNumber } from '@/utils/format'

type MagnitudeSliderProps = { label?: string; value: number; max?: number; onChange: (value: number) => void }

export function MagnitudeSlider({ label = 'En küçük deprem', value, max = 6, onChange }: MagnitudeSliderProps) {
  return (
    <label className="block">
      <span className="mb-2 flex justify-between text-sm font-semibold">
        {label} <span className="tabular-nums">{formatNumber(value, 1)}</span>
      </span>
      <input
        type="range"
        min={2}
        max={max}
        step={0.5}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="w-full accent-primary"
      />
    </label>
  )
}
