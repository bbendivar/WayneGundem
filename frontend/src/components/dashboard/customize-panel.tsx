import { cn } from 'cn'
import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, GripVertical, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { IconDisc } from '@/components/shared/icon-disc'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { CATEGORY_LABELS } from '@/utils/labels'
import { metaOf, moveWidget, type Widget } from '@/utils/widgets'
import { Backup } from './backup'
import { AddFeed } from './feed-forms'
import { WidgetEditor } from './widget-editor'

type ListProps = { widgets: Widget[]; onChange: (widgets: Widget[]) => void }

type WidgetOrderProps = ListProps & {
  /** Ayarlarından dönülen bölüm; odak ona geri verilir. */
  lastEdited: string | undefined
  onEdit: (id: string) => void
}

function WidgetOrder({ widgets, onChange, lastEdited, onEdit }: WidgetOrderProps) {
  const [dragged, setDragged] = useState<string>()
  const [announcement, setAnnouncement] = useState('')

  const step = (button: HTMLButtonElement, widget: Widget, to: number) => {
    if (to < 0 || to >= widgets.length) return
    flushSync(() => onChange(moveWidget(widgets, widget.id, to)))
    // Satır DOM'da taşınınca odak kaybolabilir; art arda basılabilsin diye geri verilir.
    button.focus()
    setAnnouncement(`${metaOf(widget).title}, ${to + 1}. sırada`)
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <ol aria-label="Ana sayfa bölümleri" className="space-y-1">
        {widgets.map((widget, index) => {
          const { title, icon, tone } = metaOf(widget)
          return (
            <li
              key={widget.id}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', title)
                setDragged(widget.id)
              }}
              onDragOver={(event) => {
                if (!dragged) return
                event.preventDefault()
                if (dragged !== widget.id) onChange(moveWidget(widgets, dragged, index))
              }}
              onDrop={(event) => event.preventDefault()}
              onDragEnd={() => setDragged(undefined)}
              className={cn(
                'flex cursor-grab items-center gap-2 rounded-xl border bg-card-solid py-1.5 pr-1.5 pl-2',
                dragged === widget.id && 'opacity-50',
              )}
            >
              <GripVertical aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <button
                type="button"
                autoFocus={lastEdited === widget.id}
                aria-label={`${title} ayarları`}
                title="Bu bölümü özelleştir"
                onClick={() => onEdit(widget.id)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left hover:text-primary"
              >
                <IconDisc icon={icon} tone={tone} className={cn('size-7', !widget.visible && 'opacity-50')} />
                <span
                  className={cn(
                    'min-w-0 truncate text-sm font-medium',
                    !widget.visible && 'text-muted-foreground line-through',
                  )}
                >
                  {title}
                </span>
                {widget.into && (
                  <span className="shrink-0 text-xs text-muted-foreground">→ {CATEGORY_LABELS[widget.into]}</span>
                )}
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </button>
              <div className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${title}: yukarı taşı`}
                  aria-disabled={index === 0}
                  className="aria-disabled:opacity-35"
                  onClick={(event) => step(event.currentTarget, widget, index - 1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${title}: aşağı taşı`}
                  aria-disabled={index === widgets.length - 1}
                  className="aria-disabled:opacity-35"
                  onClick={(event) => step(event.currentTarget, widget, index + 1)}
                >
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  role="switch"
                  aria-checked={widget.visible}
                  aria-label={`${title}: göster`}
                  title={widget.visible ? 'Gizle' : 'Göster'}
                  onClick={() =>
                    onChange(widgets.map((w) => (w.id === widget.id ? { ...w, visible: !w.visible } : w)))
                  }
                >
                  {widget.visible ? <Eye className="text-primary" /> : <EyeOff />}
                </Button>
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}

type CustomizePanelProps = ListProps & {
  /** Etkin düzenin adı. */
  layout: string
  onReset: () => void
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** Ayarları açık olan bölüm. */
  editing: string | undefined
  onEdit: (id: string | undefined) => void
}

/** Bölüm listesi; tıklanan bölümün bütün ayarları burada açılır. Sayfa görünür kalır, değişiklikler hemen uygulanır. */
export function CustomizePanel(props: CustomizePanelProps) {
  const { widgets, onChange, layout, onReset, isOpen, onOpenChange, editing, onEdit } = props
  const [isAdding, setIsAdding] = useState(false)
  const [lastEdited, setLastEdited] = useState<string>()
  const edited = widgets.find(({ id }) => id === editing)

  return (
    <Sheet modal={false} open={isOpen} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 text-primary" />
          Özelleştir
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-full gap-0 overflow-y-auto sm:max-w-sm"
        // Sayfaya tıklamak paneli kapatmaz; başka bölümün ayarı doğrudan açılabilir.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetHeader className="pr-12">
          <SheetTitle className="text-lg font-bold">Ana sayfayı özelleştir</SheetTitle>
          <SheetDescription>“{layout}” düzeni. Değişiklikler hemen uygulanır ve bu tarayıcıda saklanır.</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {edited ? (
            <WidgetEditor
              key={edited.id}
              widget={edited}
              widgets={widgets}
              onChange={(changed) => {
                onChange(widgets.map((widget) => (widget.id === edited.id ? changed : widget)))
                // Adresi değişen kaynağın kimliği de değişir; ayarları açık kalır.
                if (changed.id !== edited.id) onEdit(changed.id)
              }}
              onOpen={onEdit}
              onAdd={(added) => onChange([added, ...widgets])}
              onRemove={() => {
                onChange(widgets.filter(({ id }) => id !== edited.id))
                onEdit(undefined)
              }}
              onBack={() => {
                setLastEdited(edited.id)
                onEdit(undefined)
              }}
            />
          ) : (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                Görünümü, kaynakları ve kurları için bölüme tıklayın. Sürükleyerek ya da oklarla sıralayın.
              </p>
              <div className="mb-3 flex flex-wrap justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  aria-expanded={isAdding}
                  onClick={() => setIsAdding(!isAdding)}
                >
                  <Plus />
                  Kaynak ekle
                </Button>
                <Button variant="ghost" size="sm" onClick={onReset}>
                  <RotateCcw />
                  Varsayılana dön
                </Button>
              </div>
              {isAdding && <AddFeed widgets={widgets} onChange={onChange} />}
              <WidgetOrder widgets={widgets} onChange={onChange} lastEdited={lastEdited} onEdit={onEdit} />
              <div className="mt-5 border-t pt-4">
                <h3 className="mb-1 text-sm font-semibold">Yedek</h3>
                <Backup />
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
