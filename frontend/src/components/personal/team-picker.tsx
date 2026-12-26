import { QueryState } from '@/components/shared/states'
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from '@/components/ui/native-select'
import { useSports } from '@/hooks/queries'
import { useSettings } from '@/hooks/use-settings'
import type { Sports } from '@/types/api'
import { isSameClub } from '@/utils/teams'

/** Fikstürde adı geçen takımlar, ilk göründükleri ligin altında. */
function teamsByLeague({ leagues }: Sports) {
  const seen: string[] = []
  return leagues.map(({ id, name, upcoming, results }) => {
    const names = [...upcoming, ...results].flatMap(({ home, away }) => [home.name, away.name])
    const teams = [...new Set(names)].filter((team) => !seen.some((other) => isSameClub(team, other)))
    seen.push(...teams)
    return { id, name, teams: teams.sort((a, b) => a.localeCompare(b, 'tr')) }
  })
}

export function TeamPicker() {
  const { settings, update } = useSettings()
  return (
    <QueryState query={useSports()}>
      {({ data }) => {
        const groups = teamsByLeague(data).filter(({ teams }) => teams.length > 0)
        const isListed = groups.some(({ teams }) => teams.includes(settings.team ?? ''))
        return (
          <label className="block text-sm font-semibold [&>div]:mt-2 [&>div]:w-full">
            Takım
            <NativeSelect
              value={settings.team ?? ''}
              className="font-normal"
              onChange={(event) => update({ team: event.target.value || null })}
            >
              <NativeSelectOption value="">Takım seçin</NativeSelectOption>
              {settings.team && !isListed && (
                <NativeSelectOption value={settings.team}>{settings.team}</NativeSelectOption>
              )}
              {groups.map(({ id, name, teams }) => (
                <NativeSelectOptGroup key={id} label={name}>
                  {teams.map((team) => (
                    <NativeSelectOption key={team} value={team}>
                      {team}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
            {data.pending && (
              <span role="status" className="mt-2 block text-xs font-normal text-muted-foreground">
                Ligler yükleniyor, liste birazdan tamamlanır.
              </span>
            )}
          </label>
        )
      }}
    </QueryState>
  )
}
