import { Plus } from 'lucide-react'
import { QueryState } from '@/components/shared/states'
import { Toggle } from '@/components/shared/toggle'
import { Button } from '@/components/ui/button'
import { useNewsSources } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { Category, Publisher } from '@/types/api'
import { CATEGORY_LABELS } from '@/utils/labels'
import { isSourceOpen, toggleSource } from '@/utils/sources'

type SectionSourcesProps = {
  /** Verilmezse bütün kategoriler, başlıklarıyla listelenir. */
  category?: Category
  hasSection: (sourceId: string) => boolean
  onAddSection: (source: Publisher['source']) => void
}

/** Bir haber bölümünü besleyen yayıncılar; her biri yalnızca o bölüm için kapatılır. */
export function SectionSources({ category, hasSection, onAddSection }: SectionSourcesProps) {
  const { settings, update } = useSettings()
  const { hiddenSources } = settings

  const list = (publishers: Publisher[], shown: Category) => (
    <ul className="space-y-1">
      {publishers.map((publisher) => {
        const { source, language } = publisher
        return (
          <li key={source.id} className="flex items-center gap-2 rounded-xl border bg-card-solid px-3 py-1.5">
            <p className="min-w-0 flex-1 truncate text-sm font-medium">
              {source.name}
              {language === 'en' && <span className="font-normal text-muted-foreground"> · İngilizce</span>}
            </p>
            {!hasSection(source.id) && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${source.name}: ayrı bölüm olarak ekle`}
                title="Ana sayfaya ayrı bölüm olarak ekle"
                onClick={() => onAddSection(source)}
              >
                <Plus />
              </Button>
            )}
            <Toggle
              label={source.name}
              checked={isSourceOpen(hiddenSources, source.id, shown)}
              onChange={(open) =>
                update({ hiddenSources: toggleSource(hiddenSources, publisher, shown, open) })
              }
            />
          </li>
        )
      })}
    </ul>
  )

  return (
    <section aria-label="Kaynaklar">
      <h4 className="mb-1 text-sm font-semibold">Kaynaklar</h4>
      <p className="mb-3 text-xs text-muted-foreground">
        {category
          ? `Kapattığınız kaynak yalnızca ${CATEGORY_LABELS[category]} haberlerinden kalkar.`
          : 'Son haberler bütün bölümlerden gelir. Kapattığınız kaynak o bölümden de kalkar.'}
      </p>
      <QueryState query={useNewsSources()}>
        {({ data: { publishers } }) => {
          const of = (wanted: Category) => publishers.filter(({ categories }) => categories.includes(wanted))
          if (category) return list(of(category), category)
          const used = Object.keys(CATEGORY_LABELS).filter((id) => of(id as Category).length > 0) as Category[]
          return (
            <div className="space-y-4">
              {used.map((id) => (
                <section key={id} aria-label={CATEGORY_LABELS[id]}>
                  <h5 className="mb-1 text-xs font-semibold text-muted-foreground">{CATEGORY_LABELS[id]}</h5>
                  {list(of(id), id)}
                </section>
              ))}
            </div>
          )
        }}
      </QueryState>
    </section>
  )
}
