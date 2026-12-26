import { cn } from 'cn'
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleEllipsis,
  Columns2,
  Columns3,
  Flag,
  GalleryHorizontal,
  Globe,
  LayoutGrid,
  List,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Square,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useId } from 'react'
import { RateAlertEditor } from '@/components/economy/rate-alerts'
import { PlacePicker } from '@/components/personal/place-picker'
import { TeamPicker } from '@/components/personal/team-picker'
import { FollowedWords, MutedWords } from '@/components/personal/word-editor'
import { IconDisc } from '@/components/shared/icon-disc'
import { SwitchRow } from '@/components/shared/switch-row'
import { ChannelEditor } from '@/components/videos/channel-editor'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { categorySchema } from '@/types/api'
import {
  displayOf,
  hasCount,
  hasFooter,
  hasImages,
  hasItemViews,
  isMatches,
  maxCount,
  type Display,
  type Shape,
  type View,
  type WidgetStyle,
} from '@/utils/display'
import { CATEGORY_LABELS } from '@/utils/labels'
import type { TeamFilter } from '@/utils/teams'
import { categoryOf, idAfter, isAdded, metaOf, type Widget } from '@/utils/widgets'
import { TableLeague } from '@/components/sports/league-table'
import { SignPicker } from '@/components/astrology/sign-picker'
import { MagnitudeSlider } from '@/components/quakes/magnitude-slider'
import { EditFeed } from './feed-forms'
import { LeaguePicker } from './league-picker'
import { RatePicker } from './rate-picker'
import { SectionSources } from './section-sources'

type Option<T> = { value: T; label: string; icon: LucideIcon }

const WIDTHS: Option<Display['width']>[] = [
  { value: 1, label: 'Dar', icon: Columns3 },
  { value: 2, label: 'Orta', icon: Columns2 },
  { value: 3, label: 'Geniş', icon: RectangleHorizontal },
]
const VIEWS: Option<View>[] = [
  { value: 'list', label: 'Liste', icon: List },
  { value: 'cards', label: 'Kart', icon: LayoutGrid },
  { value: 'slider', label: 'Slider', icon: GalleryHorizontal },
]
const SHAPES: Option<Shape>[] = [
  { value: 'wide', label: 'Yatay', icon: RectangleHorizontal },
  { value: 'square', label: 'Kare', icon: Square },
  { value: 'circle', label: 'Yuvarlak', icon: Circle },
  { value: 'poster', label: 'Afiş', icon: RectangleVertical },
]
const TEAMS: Option<TeamFilter>[] = [
  { value: 'all', label: 'Hepsi', icon: CircleEllipsis },
  { value: 'turkish', label: 'Türk', icon: Flag },
  { value: 'foreign', label: 'Yabancı', icon: Globe },
]

function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className={cn('grid gap-2', options.length === 4 ? 'grid-cols-4' : 'grid-cols-3')}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border bg-card-solid p-2.5 text-xs font-medium text-muted-foreground hover:text-foreground has-checked:border-primary has-checked:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <option.icon aria-hidden="true" className="size-5" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const countLabel = (id: string) =>
  id === 'matches' ? 'Branş başına maç' : id === 'fixtures' ? 'Maç sayısı' : 'Öğe sayısı'

/** Eklenen akış kendi kutusunda durur ya da bir haber bölümüne karışır. */
function FeedPlace({ widget, widgets, onChange }: Pick<WidgetEditorProps, 'widget' | 'widgets' | 'onChange'>) {
  const target = widget.into && widgets.find(({ id }) => id === `news:${widget.into}`)
  return (
    <label className="block text-sm font-semibold [&>div]:mt-2 [&>div]:w-full">
      Nerede görünsün
      <NativeSelect
        className="font-normal"
        value={widget.into ?? ''}
        onChange={(event) =>
          onChange({ ...widget, into: categorySchema.safeParse(event.target.value).data })
        }
      >
        <NativeSelectOption value="">Kendi kutusunda</NativeSelectOption>
        {categorySchema.options.map((id) => (
          <NativeSelectOption key={id} value={id}>
            {CATEGORY_LABELS[id]} bölümünde
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {target && !target.visible && (
        <span className="mt-2 block text-xs font-normal text-destructive">
          {metaOf(target).title} bölümü bu düzende gizli; haberler o bölüm açılınca görünür.
        </span>
      )}
    </label>
  )
}

type WidgetEditorProps = {
  widget: Widget
  widgets: Widget[]
  onChange: (widget: Widget) => void
  /** Başka bir bölümün ayarlarını açar. */
  onOpen: (id: string) => void
  /** Yeni bölümü listenin başına ekler. */
  onAdd: (widget: Widget) => void
  onRemove: () => void
  onBack: () => void
}

/** Tek bir bölümün görünümü ve içeriği: genişlik, resimler, kurlar, takımlar, kaynaklar. */
export function WidgetEditor({ widget, widgets, onChange, onOpen, onAdd, onRemove, onBack }: WidgetEditorProps) {
  const { title, icon, tone } = metaOf(widget)
  const display = displayOf(widget)
  const category = categoryOf(widget.id)
  const merged = widgets.filter(({ into }) => category && into === category)
  const isFeed = idAfter('feed:', widget.id) !== undefined
  // Bir bölüme karışan akışın kendi kutusu, dolayısıyla görünüm ayarı yoktur.
  const hasBox = !widget.into
  const isTaken = (id: string) => widgets.some((other) => other.id === id)
  const set = (style: WidgetStyle) => onChange({ ...widget, style: { ...widget.style, ...style } })

  return (
    <section aria-label={`${title} ayarları`} className="space-y-5">
      <div>
        <Button autoFocus variant="ghost" size="sm" className="-ml-2 text-primary" onClick={onBack}>
          <ChevronLeft />
          Tüm bölümler
        </Button>
        <h3 className="mt-2 flex items-center gap-3 text-lg font-bold">
          <IconDisc icon={icon} tone={tone} />
          {title}
        </h3>
      </div>
      <SwitchRow
        label="Ana sayfada göster"
        checked={widget.visible}
        onChange={(visible) => onChange({ ...widget, visible })}
      />
      {isFeed && <FeedPlace widget={widget} widgets={widgets} onChange={onChange} />}
      {widget.id === 'weather' && <PlacePicker />}
      {widget.id === 'astrology' && <SignPicker />}
      {widget.id === 'team' && <TeamPicker />}
      {widget.id === 'followed' && <FollowedWords />}
      {widget.id === 'videos' && <ChannelEditor />}
      {widget.id === 'table' && <TableLeague value={display.league} onChange={(league) => set({ league })} />}
      {widget.id === 'quakes' && (
        <MagnitudeSlider value={display.magnitude} onChange={(magnitude) => set({ magnitude })} />
      )}
      {hasBox && (
        <>
          <Choice label="Genişlik" options={WIDTHS} value={display.width} onChange={(width) => set({ width })} />
          {hasItemViews(widget.id) && (
            <Choice label="Görünüm" options={VIEWS} value={display.view} onChange={(view) => set({ view })} />
          )}
          {hasImages(widget.id) && (
            <SwitchRow
              label={isMatches(widget.id) ? 'Takım logoları' : 'Resimler'}
              checked={display.images}
              onChange={(images) => set({ images })}
            />
          )}
          {hasItemViews(widget.id) && display.images && (
            <Choice label="Resim şekli" options={SHAPES} value={display.shape} onChange={(shape) => set({ shape })} />
          )}
          {hasCount(widget.id) && (
            <label className="block">
              <span className="mb-2 flex justify-between text-sm font-semibold">
                {countLabel(widget.id)} <span className="tabular-nums">{display.count}</span>
              </span>
              <input
                type="range"
                min={1}
                max={maxCount(widget.id)}
                value={display.count}
                onChange={(event) => set({ count: event.target.valueAsNumber })}
                className="w-full accent-primary"
              />
            </label>
          )}
          <SwitchRow label="Başlık" checked={display.header} onChange={(header) => set({ header })} />
          {widget.id === 'rates' && (
            <SwitchRow label="Kur adları" checked={display.labels} onChange={(labels) => set({ labels })} />
          )}
          {widget.id === 'rates' && display.labels && (
            <SwitchRow label="Son 30 günün çizgisi" checked={display.chart} onChange={(chart) => set({ chart })} />
          )}
          {hasFooter(widget.id) && (
            <SwitchRow label="Kaynak satırı" checked={display.footer} onChange={(footer) => set({ footer })} />
          )}
        </>
      )}
      {isMatches(widget.id) && (
        <>
          <SwitchRow label="Kanal bilgisi" checked={display.channels} onChange={(channels) => set({ channels })} />
          {widget.id === 'matches' && (
            <SwitchRow label="Son sonuçlar" checked={display.results} onChange={(results) => set({ results })} />
          )}
          <LeaguePicker hidden={display.hiddenLeagues} onChange={(hiddenLeagues) => set({ hiddenLeagues })} />
          <Choice label="Takımlar" options={TEAMS} value={display.teams} onChange={(teams) => set({ teams })} />
        </>
      )}
      {merged.length > 0 && (
        <section aria-label="Katılan siteler">
          <h4 className="mb-2 text-sm font-semibold">Katılan siteleriniz</h4>
          <ul className="space-y-1">
            {merged.map((feed) => (
              <li key={feed.id}>
                <button
                  type="button"
                  onClick={() => onOpen(feed.id)}
                  className="flex w-full items-center gap-2 rounded-xl border bg-card-solid px-3 py-2 text-left text-sm font-medium hover:text-primary"
                >
                  <span className="min-w-0 flex-1 truncate">{feed.title}</span>
                  {!feed.visible && <span className="text-xs font-normal text-muted-foreground">kapalı</span>}
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(widget.id === 'latest' || widget.id === 'followed') && <MutedWords />}
      {(category || widget.id === 'latest') && (
        <SectionSources
          category={category}
          hasSection={(id) => isTaken(`source:${id}`)}
          onAddSection={({ id, name }) => onAdd({ id: `source:${id}`, title: name, visible: true })}
        />
      )}
      {isFeed && (
        <div>
          <h4 className="mb-2 text-sm font-semibold">Ad ve adres</h4>
          <EditFeed widget={widget} isTaken={isTaken} onSave={onChange} />
        </div>
      )}
      {widget.id === 'rates' && (
        <div>
          <h4 className="mb-1 text-sm font-semibold">Kurlar</h4>
          <RatePicker />
        </div>
      )}
      {widget.id === 'rates' && <RateAlertEditor />}
      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button
          variant="ghost"
          size="sm"
          disabled={!widget.style}
          onClick={() => onChange({ ...widget, style: undefined })}
        >
          <RotateCcw />
          Varsayılan görünüm
        </Button>
        {isAdded(widget) && (
          <Button variant="ghost" size="sm" className="text-destructive" onClick={onRemove}>
            <Trash2 />
            Bölümü kaldır
          </Button>
        )}
      </div>
    </section>
  )
}
