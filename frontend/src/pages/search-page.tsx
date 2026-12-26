import { SearchResults } from '@/components/search/search-results'
import { DateRangeFilter, FilterBar, SelectFilter } from '@/components/shared/filters'
import { PageHeader } from '@/components/shared/page-header'
import { ListSkeleton, QueryState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { useProviders, useSearch } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { categorySchema, searchTypeSchema, type SearchType } from '@/types/api'
import { CATEGORY_LABELS, SEARCH_TYPE_LABELS } from '@/utils/labels'

export function SearchPage() {
  const { text, date, oneOf, update } = useUrlFilters()
  const q = text('q') ?? ''
  const category = oneOf('category', categorySchema)
  const source = text('source')
  const from = date('from')
  const to = date('to')
  const requested = text('type')?.split(',') ?? []
  const types = searchTypeSchema.options.filter((type) => requested.includes(type))

  const canSearch = q.length >= 2 && q.length <= 100
  const query = useSearch(
    { q, type: types.join(',') || undefined, category, source, from, to },
    canSearch,
  )
  // Bir yayıncının birden çok akışı olabilir; filtre yayıncı kimliğiyle çalışır.
  const providers = useProviders().data?.data.providers ?? []
  const publishers = [...new Map(providers.map(({ source }) => [source.id, source.name]))]

  const toggleType = (type: SearchType) => {
    const next = types.includes(type) ? types.filter((item) => item !== type) : [...types, type]
    update({ type: next.join(',') })
  }
  const hasFilter = Boolean(types.length || category || source || from || to)

  return (
    <>
      <PageHeader title="Arama">
        {canSearch
          ? `“${q}” için sonuçlar`
          : 'Aramak için üstteki kutuya 2–100 karakter yazın.'}
      </PageHeader>
      <div role="group" aria-label="Sonuç türleri" className="mb-3 flex flex-wrap gap-1.5">
        {searchTypeSchema.options.map((type) => {
          const isSelected = types.includes(type)
          return (
            <Button
              key={type}
              size="sm"
              variant={isSelected ? 'default' : 'secondary'}
              aria-pressed={isSelected}
              onClick={() => toggleType(type)}
            >
              {SEARCH_TYPE_LABELS[type]}
            </Button>
          )
        })}
      </div>
      <FilterBar
        onClear={
          hasFilter
            ? () =>
                update({
                  type: undefined,
                  category: undefined,
                  source: undefined,
                  from: undefined,
                  to: undefined,
                })
            : undefined
        }
      >
        <SelectFilter
          label="Kategori"
          allLabel="Tüm kategoriler"
          value={category}
          options={categorySchema.options.map((value) => ({
            value,
            label: CATEGORY_LABELS[value],
          }))}
          onChange={(value) => update({ category: value })}
        />
        <SelectFilter
          label="Kaynak"
          allLabel="Tüm kaynaklar"
          value={source}
          options={publishers.map(([value, label]) => ({ value, label }))}
          onChange={(value) => update({ source: value })}
        />
        <DateRangeFilter from={from} to={to} onChange={update} />
      </FilterBar>
      {canSearch && (
        <QueryState
          query={query}
          skeleton={
            <div className="glass rounded-2xl p-4">
              <ListSkeleton rows={8} />
            </div>
          }
        >
          {({ data, sources }) => <SearchResults results={data} sources={sources} />}
        </QueryState>
      )}
    </>
  )
}
