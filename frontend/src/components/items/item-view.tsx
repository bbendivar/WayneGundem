import { cn } from 'cn'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { ExternalLink } from '@/components/shared/external-link'
import { SaveButton, type Savable } from '@/components/saved/save-button'
import { RemoteImage } from '@/components/shared/remote-image'
import type { Display, Shape } from '@/utils/display'
import { toneStyle, type Tone } from '@/utils/tones'
import { Slider } from './slider'

export type Item = {
  id: string
  title: string
  url: string
  image_url: string | null
  language?: string | null
  /** Görseli olmayan öğenin kartında gösterilen simge. */
  cover?: { icon: LucideIcon; tone: Tone }
  /** Başlığın altındaki bilgiler; içindeki bağlantılar `relative z-10` olmalıdır. */
  meta: ReactNode
  /** Verilirse öğe "Sonra oku" listesine kaydedilebilir. */
  save?: Savable
}

function Meta({ item, className }: { item: Item; className: string }) {
  return (
    <div className={cn('flex items-end gap-1 text-xs text-muted-foreground', className)}>
      <div className="min-w-0 flex-1">{item.meta}</div>
      {item.save && <SaveButton item={item.save} className="-my-1" />}
    </div>
  )
}

const ROW_IMAGE: Record<Shape, string> = {
  wide: 'h-13 w-[4.75rem] rounded-xl',
  square: 'size-14 rounded-xl',
  circle: 'size-14 rounded-full',
  poster: 'h-18 w-12 rounded-lg',
}
const CARD_IMAGE: Record<Shape, string> = {
  wide: 'aspect-video w-full rounded-none',
  square: 'aspect-square w-full rounded-none',
  circle: 'mx-auto mt-3 aspect-square w-3/5 rounded-full',
  poster: 'aspect-2/3 w-full rounded-none',
}

function Title({ item, className }: { item: Item; className: string }) {
  return (
    <h3 className={cn('leading-snug font-semibold break-words group-hover:text-primary', className)}>
      {/* Bağlantı bütün öğeyi kaplar; ekran okuyucu yine tek bağlantı duyar. */}
      <ExternalLink
        href={item.url}
        lang={item.language ?? undefined}
        className="after:absolute after:inset-0 after:content-['']"
      >
        {item.title}
      </ExternalLink>
    </h3>
  )
}

function CardImage({ item: { image_url, cover }, className }: { item: Item; className: string }) {
  if (image_url || !cover) return <RemoteImage src={image_url} className={className} />
  return (
    <div
      aria-hidden="true"
      style={toneStyle(cover.tone)}
      className={cn('tone-soft flex items-center justify-center', className)}
    >
      <cover.icon className="size-10" strokeWidth={1.5} />
    </div>
  )
}

type ItemViewProps = { items: Item[]; display: Pick<Display, 'view' | 'images' | 'shape'> }

/** Aynı öğeleri liste, kart ya da slider olarak gösterir. */
export function ItemView({ items, display: { view, images, shape } }: ItemViewProps) {
  if (view === 'list') {
    return (
      <div className="list-columns">
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.id} className="group relative flex items-start gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <Title item={item} className="line-clamp-2 text-sm" />
                <Meta item={item} className="mt-1" />
              </div>
              {images && item.image_url && (
                <RemoteImage src={item.image_url} className={cn('shrink-0', ROW_IMAGE[shape])} />
              )}
            </li>
          ))}
        </ul>
      </div>
    )
  }
  const cards = items.map((item) => (
    <li
      key={item.id}
      className="group relative flex min-w-0 snap-start flex-col overflow-hidden rounded-2xl bg-secondary focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset"
    >
      {images && <CardImage item={item} className={CARD_IMAGE[shape]} />}
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Title item={item} className="line-clamp-3 text-sm" />
        <Meta item={item} className="mt-auto" />
      </div>
    </li>
  ))
  return view === 'slider' ? <Slider>{cards}</Slider> : <ul className="tile-grid">{cards}</ul>
}
