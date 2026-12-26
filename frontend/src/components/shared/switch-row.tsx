import { Toggle } from './toggle'

type SwitchRowProps = {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** Adı solda, anahtarı sağda duran ayar satırı. */
export function SwitchRow({ label, description, checked, onChange }: SwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  )
}
