import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useSyncedState } from '@/hooks/use-synced-state'

type Option = { value: string; label: string }

export function SelectFilter({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string
  allLabel: string
  value: string | undefined
  options: Option[]
  onChange: (value: string | undefined) => void
}) {
  const isKnown = !value || options.some((option) => option.value === value)
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground [&>div]:w-full">
      {label}
      <NativeSelect
        size="sm"
        className="text-foreground"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <NativeSelectOption value="">{allLabel}</NativeSelectOption>
        {!isKnown && <NativeSelectOption value={value}>Seçili {label.toLocaleLowerCase('tr')}</NativeSelectOption>}
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  )
}

function DateFilter({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: string | undefined
  min?: string
  max?: string
  onChange: (value: string | undefined) => void
}) {
  const [text, setText] = useSyncedState(value ?? '')
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <Input
        type="date"
        className="h-8 px-2 text-sm text-foreground"
        value={text}
        min={min}
        max={max}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          // Yıl elle yazılırken oluşan "0002-…" gibi ara değerler uygulanmaz.
          if (next === '' || next >= '2000') onChange(next || undefined)
        }}
      />
    </label>
  )
}

export function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  from: string | undefined
  to: string | undefined
  onChange: (changes: { from?: string | undefined; to?: string | undefined }) => void
}) {
  return (
    <>
      <DateFilter
        label="Başlangıç"
        value={from}
        max={to}
        onChange={(value) => onChange({ from: value })}
      />
      <DateFilter
        label="Bitiş"
        value={to}
        min={from}
        onChange={(value) => onChange({ to: value })}
      />
    </>
  )
}

export function FilterBar({ children, onClear }: { children: ReactNode; onClear?: () => void }) {
  return (
    <div
      role="group"
      aria-label="Filtreler"
      className="mb-4 grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap"
    >
      {children}
      {onClear && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          Filtreleri temizle
        </Button>
      )}
    </div>
  )
}
