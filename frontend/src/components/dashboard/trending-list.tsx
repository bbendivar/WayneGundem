import { Link } from 'react-router'
import { ExternalLink } from '@/components/shared/external-link'
import type { TopicTrend } from '@/types/api'

export function TrendingList({ topics }: { topics: TopicTrend[] }) {
  return (
    <ul className="divide-y">
      {topics.map((topic) => (
        <li key={topic.term} className="py-2">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="min-w-0 text-sm font-semibold break-words">
              <Link
                to={`/arama?${new URLSearchParams({ q: topic.term })}`}
                className="underline-offset-2 hover:text-primary hover:underline"
              >
                {topic.term}
              </Link>
            </h3>
            <span className="shrink-0 text-xs text-muted-foreground">
              {topic.count} haber · {topic.source_count} kaynak
            </span>
          </div>
          {topic.items[0] && (
            <p className="truncate text-xs text-muted-foreground">
              <ExternalLink
                href={topic.items[0].url}
                lang={topic.items[0].language}
                className="hover:underline"
              >
                {topic.items[0].title}
              </ExternalLink>
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
