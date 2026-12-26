import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePlaces } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'

/** Hava durumu için şehir ya da ilçe arar. */
export function PlacePicker() {
  const { settings, update } = useSettings()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  const query = usePlaces(asked)
  return (
    <div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setAsked(text.trim())
        }}
      >
        <label className="min-w-0 flex-1 text-sm font-semibold">
          Şehir
          <Input
            className="mt-2 font-normal"
            value={text}
            minLength={2}
            maxLength={100}
            placeholder={settings.place?.name ?? 'İstanbul'}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <Button type="submit" variant="outline" disabled={text.trim().length < 2}>
          Bul
        </Button>
      </form>
      {asked && (
        <QueryState query={query} skeleton={<ListSkeleton rows={2} />}>
          {({ data, sources }) =>
            data.items.length === 0 ? (
              <EmptyState sources={sources}>“{asked}” bulunamadı. İl adını deneyin.</EmptyState>
            ) : (
              <ul className="mt-2 space-y-1">
                {data.items.slice(0, 6).map(({ id, name, region, latitude, longitude }) => (
                  <li key={id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-xl border bg-card-solid px-3 py-2 text-left text-sm hover:text-primary"
                      onClick={() => {
                        update({ place: { name, region, latitude, longitude } })
                        setAsked('')
                        setText('')
                      }}
                    >
                      <MapPin aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0">
                        <span className="font-medium">{name}</span>
                        {region && <span className="text-muted-foreground"> · {region}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryState>
      )}
    </div>
  )
}
