import { Clapperboard, ShoppingBag, Tv } from 'lucide-react'
import { EpisodeItems, MovieItems, upcomingEpisodes } from '@/components/screen/screen-items'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import { useScreen } from '@/hooks/queries'

const DISPLAY = { view: 'cards', images: true, shape: 'poster' } as const

export function ScreenPage() {
  return (
    <>
      <PageHeader title="Film ve dizi">Türk televizyonunda bu haftanın dizileri ve filmler.</PageHeader>
      <QueryState query={useScreen()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => {
          const only = (id: string) => sources.filter((source) => source.id === id)
          const episodes = upcomingEpisodes(data.episodes)
          return (
            <div className="space-y-4">
              <Block title="Televizyonda diziler" description="Önümüzdeki yedi gün. Kanal yayın saatini değiştirebilir." icon={Tv} tone="violet">
                {episodes.length === 0 ? (
                  <EmptyState sources={only('tvmaze')}>Bu hafta için dizi bilgisi yok.</EmptyState>
                ) : (
                  <div className="@container">
                    <EpisodeItems items={episodes} display={DISPLAY} />
                  </div>
                )}
                <SourceFooter sources={only('tvmaze')} />
              </Block>
              <Block title="Vizyondaki filmler" icon={Clapperboard} tone="red">
                {data.cinema === null ? (
                  <p className="text-sm text-muted-foreground">
                    Sinema listesi için anahtarsız, kullanımı serbest bir kaynak bulunamadı. Ücretsiz bir TMDB
                    anahtarı eklenirse Türkiye’de vizyondaki filmler burada görünür; nasıl ekleneceği README’de yazar.
                  </p>
                ) : data.cinema.length === 0 ? (
                  <EmptyState sources={only('tmdb')}>Vizyon listesi boş.</EmptyState>
                ) : (
                  <div className="@container">
                    <MovieItems items={data.cinema} display={DISPLAY} />
                  </div>
                )}
                <SourceFooter sources={only('tmdb')} />
                {data.cinema !== null && (
                  <p className="text-xs text-muted-foreground">
                    Bu ürün TMDB API’sini kullanır; TMDB tarafından onaylanmış veya sertifikalandırılmış değildir.
                  </p>
                )}
              </Block>
              <Block
                title="Evde izlemek için"
                description="Apple TV Türkiye mağazasında şu anda en çok satan filmler; sinema listesi değildir."
                icon={ShoppingBag}
                tone="blue"
              >
                {data.digital.length === 0 ? (
                  <EmptyState sources={only('itunes')}>Film listesi şu anda boş.</EmptyState>
                ) : (
                  <div className="@container">
                    <MovieItems items={data.digital} display={DISPLAY} />
                  </div>
                )}
                <SourceFooter sources={only('itunes')} />
              </Block>
            </div>
          )
        }}
      </QueryState>
    </>
  )
}
