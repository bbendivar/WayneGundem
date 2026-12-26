import { NewsBrowser } from '@/components/news/news-browser'
import { PageHeader } from '@/components/shared/page-header'
import { TabLinks } from '@/components/shared/tab-links'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { categorySchema } from '@/types/api'
import { CATEGORY_LABELS } from '@/utils/labels'

export function NewsPage() {
  const { oneOf } = useUrlFilters()
  const category = oneOf('category', categorySchema)
  return (
    <>
      <PageHeader title="Haberler" />
      <TabLinks
        label="Haber kategorileri"
        tabs={[
          { label: 'Tümü', to: '/haberler', active: !category },
          ...categorySchema.options.map((value) => ({
            label: CATEGORY_LABELS[value],
            to: `/haberler?category=${value}`,
            active: category === value,
          })),
        ]}
      />
      <NewsBrowser
        title={category ? `${CATEGORY_LABELS[category]} haberleri` : 'Tüm haberler'}
        category={category}
      />
    </>
  )
}
