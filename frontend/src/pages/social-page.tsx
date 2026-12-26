import type { ReactNode } from 'react'
import { Block } from '@/components/shared/block'
import { ExternalLink } from '@/components/shared/external-link'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import { TrendGrid, TrendList } from '@/components/social/trend-cards'
import { Button } from '@/components/ui/button'
import { useSocial } from '@/hooks/queries'
import type { SocialPlatform, SourceStatus } from '@/types/api'

/** Verisi alınamayan platform: nedenini söyler, kullanıcıyı platforma gönderir. */
function Unavailable({
  title,
  link,
  children,
}: {
  title: string
  link: { href: string; label: string }
  children: ReactNode
}) {
  return (
    <Block title={title}>
      <p className="mb-4 max-w-prose text-sm text-muted-foreground">{children}</p>
      <Button asChild size="sm">
        <ExternalLink href={link.href}>{link.label}</ExternalLink>
      </Button>
    </Block>
  )
}

function Platforms({
  platforms,
  sources,
}: {
  platforms: SocialPlatform[]
  sources: SourceStatus[]
}) {
  const find = (id: string) => platforms.find((platform) => platform.id === id)
  const block = (id: string, title: string, description: string, view: 'grid' | 'list') => {
    const platform = find(id)
    if (!platform) return null
    const own = sources.filter((source) => source.id === id)
    const View = view === 'grid' ? TrendGrid : TrendList
    return (
      <Block title={title} description={description}>
        {platform.items.length === 0 ? (
          <EmptyState sources={own}>Şu anda trend yok.</EmptyState>
        ) : (
          <View items={platform.items} />
        )}
        <SourceFooter sources={own} />
      </Block>
    )
  }

  return (
    <div className="space-y-4">
      {block('google_trends', 'Türkiye ne arıyor?', 'Google’da şu anda aranması hızla artan konular.', 'grid')}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {find('x')?.configured ? (
          block('x', 'X’te Türkiye gündemi', 'X’in resmî Türkiye trend listesi.', 'list')
        ) : (
          <Unavailable
            title="X’te Türkiye gündemi"
            link={{ href: 'https://x.com/explore/tabs/trending', label: 'Gündemi X’te aç' }}
          >
            X, trend listesini yalnızca ücretli API ile veriyor (Aralık 2026’da istek başına 0,010
            $). Kendi anahtarınızı GÜNDEM klasöründeki <code>.env</code> dosyasına <code>X_BEARER_TOKEN</code>{' '}
            olarak ekleyip backend’i yeniden başlatınca liste burada görünür.
          </Unavailable>
        )}
        <Unavailable
          title="Threads"
          link={{ href: 'https://www.threads.com/search', label: 'Threads’i aç' }}
        >
          Threads otomatik veri toplamayı yasaklıyor; resmî trend servisi de Türkiye’yi kapsamıyor.
          Bu yüzden burada liste gösteremiyoruz.
        </Unavailable>
      </div>
      {block('mastodon', 'Mastodon’da en çok paylaşılanlar', 'Dünya geneli, çoğu İngilizce.', 'grid')}
      {block('bluesky', 'Bluesky trendleri', 'Dünya geneli, İngilizce.', 'list')}
    </div>
  )
}

export function SocialPage() {
  return (
    <>
      <PageHeader title="Sosyal medya">İnsanlar şu anda ne arıyor, ne paylaşıyor?</PageHeader>
      <QueryState
        query={useSocial()}
        skeleton={
          <div className="glass rounded-[1.75rem] p-5">
            <GridSkeleton />
          </div>
        }
      >
        {({ data, sources }) => <Platforms platforms={data.platforms} sources={sources} />}
      </QueryState>
    </>
  )
}
