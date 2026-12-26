import { NewsBrowser } from '@/components/news/news-browser'
import { PageHeader } from '@/components/shared/page-header'
import { TabLinks } from '@/components/shared/tab-links'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { topicSchema } from '@/types/api'
import { TOPIC_LABELS } from '@/utils/labels'

export function TechnologyPage() {
  const { oneOf } = useUrlFilters()
  const topic = oneOf('topic', topicSchema)
  return (
    <>
      <PageHeader title="Teknoloji" />
      <TabLinks
        label="Teknoloji konuları"
        tabs={[
          { label: 'Tümü', to: '/teknoloji', active: !topic },
          ...topicSchema.options.map((value) => ({
            label: TOPIC_LABELS[value],
            to: `/teknoloji?topic=${value}`,
            active: topic === value,
          })),
        ]}
      />
      <NewsBrowser
        title={topic ? TOPIC_LABELS[topic] : 'Tüm teknoloji haberleri'}
        path="/technology"
        topic={topic}
      />
    </>
  )
}
