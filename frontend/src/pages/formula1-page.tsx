import { CalendarDays, Flag, ListOrdered, Timer, Users } from 'lucide-react'
import { Block } from '@/components/shared/block'
import { PageHeader } from '@/components/shared/page-header'
import { SourceFooter } from '@/components/shared/source-info'
import { EmptyState, GridSkeleton, QueryState } from '@/components/shared/states'
import {
  driverRows,
  NextRace,
  RaceList,
  Ranking,
  resultRows,
  teamRows,
} from '@/components/sports/formula1'
import { useFormula1 } from '@/hooks/queries'
import { formatDay } from '@/utils/format'

export function Formula1Page() {
  return (
    <>
      <PageHeader title="Formula 1">Yarış takvimi, sonuçlar ve puan durumu. Saatler Türkiye saatidir.</PageHeader>
      <QueryState query={useFormula1()} skeleton={<GridSkeleton />}>
        {({ data, sources }) => {
          const { next_season: next, last_race: last } = data
          const { season, races } = next && next.races.length > 0 ? next : data
          const ranking = (label: string, rows: ReturnType<typeof driverRows>) =>
            rows.length > 0 ? (
              <Ranking label={label} rows={rows} />
            ) : (
              <EmptyState sources={sources}>Bilgi yok.</EmptyState>
            )
          return (
            <>
              <div className="grid items-start gap-4 lg:grid-cols-3">
                <Block title="Sıradaki yarış" icon={Flag} tone="red" className="lg:col-span-3">
                  <NextRace data={data} />
                </Block>
                <Block
                  title="Son yarış"
                  description={last ? `${last.name}, ${formatDay(last.date)}` : undefined}
                  icon={Timer}
                  tone="blue"
                >
                  {ranking('Son yarışın sonucu', resultRows(data).slice(0, 10))}
                </Block>
                <Block title={`${data.season} pilotlar`} icon={ListOrdered} tone="amber">
                  {ranking('Pilotlar sıralaması', driverRows(data))}
                </Block>
                <Block title={`${data.season} takımlar`} icon={Users} tone="teal">
                  {ranking('Takımlar sıralaması', teamRows(data))}
                </Block>
                <Block title={`${season} takvimi`} icon={CalendarDays} tone="green" className="lg:col-span-3">
                  {races.length > 0 ? (
                    <div className="@container">
                      <div className="list-columns">
                        <RaceList races={races} season={season} />
                      </div>
                    </div>
                  ) : (
                    <EmptyState sources={sources}>Takvim yok.</EmptyState>
                  )}
                </Block>
              </div>
              <SourceFooter sources={sources} />
            </>
          )
        }}
      </QueryState>
    </>
  )
}
