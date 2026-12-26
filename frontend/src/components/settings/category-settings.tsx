import { cn } from 'cn'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { SourceList } from '@/components/dashboard/section-sources'
import { QueryState } from '@/components/shared/states'
import { Toggle } from '@/components/shared/toggle'
import { useNewsSources } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import { categorySchema, type Category, type Publisher } from '@/types/api'
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/utils/labels'
import { isSourceOpen } from '@/utils/sources'

function CategoryRow({ category, publishers }: { category: Category; publishers: Publisher[] }) {
  const { settings, update } = useSettings()
  const { hiddenCategories, hiddenSources } = settings
  const [isOpen, setIsOpen] = useState(false)
  const isShown = !hiddenCategories.includes(category)
  const openCount = publishers.filter(({ source }) => isSourceOpen(hiddenSources, source.id, category)).length
  const label = CATEGORY_LABELS[category]
  const Icon = CATEGORY_ICONS[category]
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`${label} kaynakları`}
          onClick={() => setIsOpen(!isOpen)}
          className={cn('flex min-w-0 flex-1 items-center gap-2 text-left text-sm', !isShown && 'opacity-60')}
        >
          <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium">{label}</span>
          <span className="text-xs text-muted-foreground">
            {isShown ? `${openCount}/${publishers.length} kaynak açık` : 'kapalı'}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn('size-4 text-muted-foreground transition-transform', isOpen && 'rotate-180')}
          />
        </button>
        <Toggle
          label={`${label} haberleri`}
          checked={isShown}
          onChange={(shown) =>
            update({
              hiddenCategories: shown
                ? hiddenCategories.filter((id) => id !== category)
                : [...hiddenCategories, category],
            })
          }
        />
      </div>
      {isOpen && (
        <div className="mt-2">
          <SourceList publishers={publishers} category={category} />
        </div>
      )}
    </li>
  )
}

/** Haber kategorileri ve her birinin kaynakları. */
export function CategorySettings() {
  return (
    <>
      <p className="mb-1 text-xs text-muted-foreground">
        Kapattığınız kategori ana sayfadan, son haberlerden ve özetten kalkar. Kaynaklarını görmek için adına basın.
      </p>
      <QueryState query={useNewsSources()}>
        {({ data: { publishers } }) => (
          <ul className="divide-y">
            {categorySchema.options.map((category) => (
              <CategoryRow
                key={category}
                category={category}
                publishers={publishers.filter(({ categories }) => categories.includes(category))}
              />
            ))}
          </ul>
        )}
      </QueryState>
    </>
  )
}
