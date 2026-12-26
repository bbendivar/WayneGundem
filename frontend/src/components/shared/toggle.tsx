import { cn } from 'cn'

/** Aç/kapat anahtarı. */
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex h-6 w-10 shrink-0 items-center rounded-full border border-input p-0.5 transition-colors',
        checked && 'border-primary bg-primary',
      )}
    >
      <span
        className={cn(
          'size-4 rounded-full bg-input transition-transform',
          checked && 'translate-x-4 bg-primary-foreground',
        )}
      />
    </button>
  )
}
