import { Search } from 'lucide-react'
import type { Ref } from 'react'
import { Input } from '@/components/ui/input'
import { useSyncedState } from '@/hooks/use-synced-state'

type SearchFormProps = {
  label: string
  placeholder: string
  value: string
  onSearch: (query: string) => void
  inputRef?: Ref<HTMLInputElement>
  /** Sağda gösterilen kısayol. */
  shortcut?: string
}

export function SearchForm({ label, placeholder, value, onSearch, inputRef, shortcut }: SearchFormProps) {
  const [text, setText] = useSyncedState(value)
  return (
    <form
      role="search"
      aria-label={label}
      className="relative w-full min-w-0"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(text.trim())
      }}
    >
      <button
        type="submit"
        aria-label="Ara"
        className="absolute inset-y-0 left-0 flex w-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
      >
        <Search aria-hidden="true" className="size-4.5" />
      </button>
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={text}
        required
        minLength={2}
        maxLength={100}
        className="h-11 rounded-full border-border bg-card-solid pl-11 md:text-[0.9375rem]"
        onChange={(event) => setText(event.target.value)}
      />
      {shortcut && !text && (
        <kbd className="pointer-events-none absolute inset-y-0 right-5 hidden items-center font-sans text-xs font-medium text-muted-foreground lg:flex">
          {shortcut}
        </kbd>
      )}
    </form>
  )
}
