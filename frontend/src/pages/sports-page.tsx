import { CalendarClock, ListChecks, ListOrdered } from 'lucide-react'
import { useState } from 'react'
import { NewsBrowser } from '@/components/news/news-browser'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/states'
import { TabLinks } from '@/components/shared/tab-links'
import { ChannelNote } from '@/components/sports/channel-note'
import { FixtureList } from '@/components/sports/fixture-list'
import { LeagueTable } from '@/components/sports/league-table'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useSports } from '@/hooks/queries'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { sportSchema, type League } from '@/types/api'
import { resultsOf, SPORTS, upcomingOf, type Fixture } from '@/utils/sports'

const FIRST_COUNT = 15

/** Uzun programın başını gösterir; gerisi istenince açılır. */
function LongList({ matches }: { matches: Fixture[] }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="@container">
      <FixtureList matches={isOpen ? matches : matches.slice(0, FIRST_COUNT)} />
      {!isOpen && matches.length > FIRST_COUNT && (
        <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
          Tümünü göster ({matches.length})
        </Button>
      )}
    </div>
  )
}

/** Birden çok ligde tablo varsa yalnızca seçilen gösterilir; sonuçlar aşağı itilmez. */
function Standings({ leagues }: { leagues: League[] }) {
  const [chosen, setChosen] = useState('')
  const league = leagues.find(({ id }) => id === chosen) ?? leagues[0]
  if (!league) return null
  return (
    <Block title="Puan durumu" description={leagues.length === 1 ? league.name : undefined} icon={ListOrdered} tone="amber">
      {leagues.length > 1 && (
        <NativeSelect aria-label="Lig" className="mb-2" value={league.id} onChange={(event) => setChosen(event.target.value)}>
          {leagues.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      <LeagueTable league={league} />
    </Block>
  )
}

function Fixtures() {
  const { text } = useUrlFilters()
  return (
    <QueryState
      query={useSports()}
      skeleton={
        <div className="glass rounded-[1.75rem] p-5">
          <ListSkeleton rows={8} />
        </div>
      }
    >
      {({ data, sources }) => {
        const league = data.leagues.find(({ id }) => id === text('lig'))
        const sport = league?.sport ?? sportSchema.safeParse(text('spor')).data
        const ofSport = data.leagues.filter((other) => !sport || other.sport === sport)
        const shown = league ? [league] : ofSport
        const upcoming = upcomingOf(shown)
        const results = resultsOf(shown)
        const empty = (text: string) =>
          data.pending ? <ListSkeleton /> : <EmptyState sources={sources}>{text}</EmptyState>
        return (
          <>
            <TabLinks
              label="Branşlar"
              tabs={[
                { label: 'Hepsi', to: '/spor', active: !sport },
                ...SPORTS.map(({ id, label }) => ({ label, to: `/spor?spor=${id}`, active: id === sport })),
                { label: 'Formula 1', to: '/formula-1', active: false },
              ]}
            />
            {sport && ofSport.length > 1 && (
              <TabLinks
                label="Ligler"
                tabs={[
                  { label: 'Bütün ligler', to: `/spor?spor=${sport}`, active: !league },
                  ...ofSport.map(({ id, name }) => ({
                    label: name,
                    to: `/spor?lig=${id}`,
                    active: id === league?.id,
                  })),
                ]}
              />
            )}
            <div className="grid items-start gap-4 md:grid-cols-2">
              <Block title="Fikstür" icon={CalendarClock} tone="green">
                {upcoming.length === 0 ? (
                  empty('Açıklanmış maç yok.')
                ) : (
                  <LongList key={league?.id ?? sport} matches={upcoming} />
                )}
                {data.pending && upcoming.length > 0 && (
                  <p role="status" className="text-xs text-muted-foreground">
                    Diğer ligler yükleniyor…
                  </p>
                )}
                <ChannelNote matches={upcoming} />
                <SourceFooter sources={sources} />
              </Block>
              <div className="space-y-4">
                <Standings leagues={shown.filter(({ table }) => table)} />
                <Block title="Son sonuçlar" icon={ListChecks} tone="blue">
                  {results.length === 0 ? empty('Sonuç yok.') : <LongList key={league?.id ?? sport} matches={results} />}
                </Block>
              </div>
            </div>
          </>
        )
      }}
    </QueryState>
  )
}

export function SportsPage() {
  return (
    <>
      <PageHeader title="Spor">Fikstür, sonuçlar ve spor haberleri. Saatler Türkiye saatidir.</PageHeader>
      <div className="mb-6">
        <Fixtures />
      </div>
      <NewsBrowser title="Spor haberleri" category="sports" />
    </>
  )
}
