import { Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { Block } from '@/components/shared/block'
import { ListSkeleton, QueryState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { useSummary, useWriteSummary } from '@/hooks/queries'
import { formatClock } from '@/utils/format'

/** Günün haberlerinin Claude ile özeti. Ücretli olduğu için yalnızca istenince yazılır. */
export function AiSummary() {
  const query = useSummary()
  const write = useWriteSummary()
  return (
    <Block title="Yapay zekâ özeti" icon={Sparkles} tone="violet">
      <QueryState query={query} skeleton={<ListSkeleton rows={2} />}>
        {({ data: { configured, summary, remaining_today, daily_limit } }) => {
          if (!configured) {
            return (
              <p className="text-sm text-muted-foreground">
                Günün haberlerini birkaç cümlede özetler. Çalışması için kendi Claude anahtarınız gerekir;{' '}
                <Link to="/ayarlar" className="font-semibold text-primary underline underline-offset-2">
                  nasıl eklenir?
                </Link>
              </p>
            )
          }
          return (
            <>
              {summary && (
                <>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm">
                    {summary.lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {summary.news_count} haberin başlığı ve kısa açıklamasından Claude yazdı ({formatClock(summary.created_at)}).
                    Hata yapabilir; ayrıntı için habere bakın.
                  </p>
                </>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button
                  size="sm"
                  variant={summary ? 'outline' : 'default'}
                  disabled={write.isPending || remaining_today === 0}
                  onClick={() => write.mutate()}
                >
                  <Sparkles />
                  {write.isPending ? 'Yazılıyor…' : summary ? 'Yenile' : 'Özetle'}
                </Button>
                <span className="text-xs text-muted-foreground">
                  Haber başlıkları Anthropic’e gönderilir ve ücretlidir. Bugün kalan: {remaining_today}/{daily_limit}.
                  Özet saatte en çok bir kez yenilenir.
                </span>
              </div>
              {write.isError && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {write.error.message}
                </p>
              )}
            </>
          )
        }}
      </QueryState>
    </Block>
  )
}
