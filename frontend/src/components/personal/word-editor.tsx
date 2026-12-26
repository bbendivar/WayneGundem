import { X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSettings } from '@/hooks/use-settings'

const MAX_WORDS = 50

type WordEditorProps = { field: 'followed' | 'muted'; label: string; hint: string }

/** Takip edilen ya da gizlenen kelimeler. Virgülle birden çok kelime eklenebilir. */
export function WordEditor({ field, label, hint }: WordEditorProps) {
  const { settings, update } = useSettings()
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const words = settings[field]

  const add = () => {
    const typed = text.split(',').map((word) => word.trim().replace(/\s+/g, ' ')).filter(Boolean)
    if (typed.length === 0) return
    if (typed.some((word) => word.length < 2 || word.length > 100 || !/[\p{L}\p{N}]{2}/u.test(word))) {
      setProblem('Her kelime en az 2 harf ya da rakam içermeli.')
      return
    }
    const known = new Set(words.map((word) => word.toLocaleLowerCase('tr')))
    const fresh = [...new Set(typed)].filter((word) => !known.has(word.toLocaleLowerCase('tr')))
    if (words.length + fresh.length > MAX_WORDS) {
      setProblem(`En çok ${MAX_WORDS} kelime eklenebilir.`)
      return
    }
    setProblem('')
    setText('')
    update({ [field]: [...words, ...fresh] })
  }

  return (
    <section aria-label={label}>
      <h4 className="mb-1 text-sm font-semibold">{label}</h4>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          add()
        }}
      >
        <Input
          aria-label={`${label}: yeni kelime`}
          value={text}
          placeholder={hint}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={!text.trim()}>
          Ekle
        </Button>
      </form>
      {problem && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {problem}
        </p>
      )}
      {words.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {words.map((word) => (
            <li key={word} className="flex items-center gap-1 rounded-full border bg-card-solid py-0.5 pr-1 pl-3 text-sm">
              {word}
              <button
                type="button"
                aria-label={`${word}: çıkar`}
                onClick={() => update({ [field]: words.filter((other) => other !== word) })}
                className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export const FollowedWords = () => (
  <WordEditor field="followed" label="Takip edilen kelimeler" hint="Galatasaray, iPhone, faiz" />
)
export const MutedWords = () => (
  <WordEditor field="muted" label="Gizlenen kelimeler" hint="Görmek istemedikleriniz" />
)
