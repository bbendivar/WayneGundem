import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { lookupMessage, useFeedLookup } from '@/hooks/use-feed-lookup'
import { idAfter, type Widget } from '@/utils/widgets'

type AddFeedProps = { widgets: Widget[]; onChange: (widgets: Widget[]) => void }

const addressProps = {
  inputMode: 'url',
  autoCapitalize: 'none',
  spellCheck: false,
  maxLength: 2000,
} as const

/** Adresi verilen siteyi ana sayfaya bölüm olarak ekler. */
export function AddFeed({ widgets, onChange }: AddFeedProps) {
  const lookup = useFeedLookup()
  const [address, setAddress] = useState('')
  const [notice, setNotice] = useState('')

  const submit = () => {
    setNotice('')
    lookup.mutate(address.trim(), {
      onSuccess: ({ data }) => {
        setAddress('')
        const id = `feed:${data.url}`
        if (widgets.some((widget) => widget.id === id)) {
          setNotice(`${data.title} zaten ekli.`)
          return
        }
        onChange([{ id, title: data.title, visible: true }, ...widgets])
        setNotice(`${data.title} ana sayfanın en üstüne eklendi. Bir bölüme katmak için adına tıklayın.`)
      },
    })
  }

  return (
    <section aria-label="Kaynak ekle" className="mb-4 rounded-xl border bg-card-solid p-3">
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (address.trim()) submit()
        }}
      >
        <label className="min-w-0 flex-1 text-xs text-muted-foreground">
          <span className="mb-1 block">Site veya RSS adresi</span>
          <Input
            autoFocus
            {...addressProps}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="ornek.com"
            aria-invalid={lookup.isError}
            aria-describedby="kaynak-durumu"
          />
        </label>
        <Button type="submit" disabled={!address.trim() || lookup.isPending} aria-label="Adresi ekle">
          {lookup.isPending ? 'Aranıyor…' : 'Ekle'}
        </Button>
      </form>
      <p id="kaynak-durumu" role="status" className="mt-2 text-xs text-muted-foreground">
        {lookup.isError ? (
          <span className="text-destructive">Eklenemedi: {lookupMessage(lookup.error)}</span>
        ) : (
          notice || 'RSS yayını olan siteler eklenebilir.'
        )}
      </p>
    </section>
  )
}

type EditFeedProps = {
  widget: Widget
  isTaken: (id: string) => boolean
  onSave: (widget: Widget) => void
}

/** Eklenen kaynağın adı ve adresi. */
export function EditFeed({ widget, isTaken, onSave }: EditFeedProps) {
  const lookup = useFeedLookup()
  const url = idAfter('feed:', widget.id) ?? ''
  const [title, setTitle] = useState(widget.title ?? '')
  const [address, setAddress] = useState(url)
  const [problem, setProblem] = useState('')

  const submit = () => {
    const newTitle = title.trim()
    if (address.trim() === url) {
      onSave({ ...widget, title: newTitle || widget.title })
      return
    }
    setProblem('')
    lookup.mutate(address.trim(), {
      onSuccess: ({ data }) => {
        const id = `feed:${data.url}`
        if (id !== widget.id && isTaken(id)) {
          setProblem('Bu kaynak zaten ekli.')
          return
        }
        // Ad elle değiştirilmediyse yeni sitenin adı kullanılır.
        const isRenamed = newTitle !== '' && newTitle !== widget.title
        onSave({ ...widget, id, title: isRenamed ? newTitle : data.title })
      },
    })
  }

  return (
    <form
      aria-label={`${widget.title}: düzenle`}
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (address.trim()) submit()
      }}
    >
      <label className="block text-xs text-muted-foreground">
        <span className="mb-1 block">Ad</span>
        <Input value={title} maxLength={60} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="block text-xs text-muted-foreground">
        <span className="mb-1 block">Adres</span>
        <Input {...addressProps} value={address} onChange={(event) => setAddress(event.target.value)} />
      </label>
      {(problem || lookup.isError) && (
        <p role="alert" className="text-xs text-destructive">
          {problem || (lookup.error && lookupMessage(lookup.error))}
        </p>
      )}
      <Button type="submit" size="sm" disabled={!address.trim() || lookup.isPending}>
        {lookup.isPending ? 'Aranıyor…' : 'Kaydet'}
      </Button>
    </form>
  )
}
