import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { lookupMessage, useFeedLookup } from '@/hooks/use-feed-lookup'
import { useSettings } from '@/hooks/use-settings'
import { channelUrl } from '@/utils/youtube'

const MAX_CHANNELS = 20

/** Takip edilen YouTube kanalları: ekleme ve çıkarma. */
export function ChannelEditor() {
  const { settings, update } = useSettings()
  const { channels } = settings
  const lookup = useFeedLookup()
  const [address, setAddress] = useState('')
  const [notice, setNotice] = useState('')
  const isFull = channels.length >= MAX_CHANNELS

  const submit = () => {
    const url = channelUrl(address)
    lookup.reset()
    if (!url) {
      setNotice('Kanalın @adını ya da youtube.com bağlantısını yazın.')
      return
    }
    setNotice('')
    lookup.mutate(url, {
      onSuccess: ({ data }) => {
        setAddress('')
        if (channels.some((channel) => channel.url === data.url)) {
          setNotice(`${data.title} zaten ekli.`)
          return
        }
        update({ channels: [...channels, { url: data.url, title: data.title }] })
        setNotice(`${data.title} eklendi.`)
      },
    })
  }

  return (
    <section aria-label="YouTube kanalları">
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <label className="min-w-0 flex-1 text-xs text-muted-foreground">
          <span className="mb-1 block">YouTube kanalı</span>
          <Input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="@trthaber"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={300}
          />
        </label>
        <Button type="submit" variant="outline" disabled={!address.trim() || lookup.isPending || isFull}>
          {lookup.isPending ? 'Aranıyor…' : 'Kanal ekle'}
        </Button>
      </form>
      <p role="status" className="mt-2 text-xs text-muted-foreground">
        {lookup.isError ? (
          <span className="text-destructive">Eklenemedi: {lookupMessage(lookup.error)}</span>
        ) : (
          notice || (isFull ? `En çok ${MAX_CHANNELS} kanal eklenebilir.` : 'Kanalın son videoları burada listelenir.')
        )}
      </p>
      {channels.length > 0 && (
        <ul className="mt-2 space-y-1">
          {channels.map(({ url, title }) => (
            <li key={url} className="flex items-center gap-2 rounded-xl border bg-card-solid py-1 pr-1 pl-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{title}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${title}: kanalı çıkar`}
                title="Kanalı çıkar"
                onClick={() => update({ channels: channels.filter((channel) => channel.url !== url) })}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
