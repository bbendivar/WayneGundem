import { QueryState } from '@/components/shared/states'
import { Toggle } from '@/components/shared/toggle'
import { useSports } from '@/hooks/queries'
import { SPORTS } from '@/utils/sports'

type LeaguePickerProps = { hidden: string[]; onChange: (hidden: string[]) => void }

/** Bölümde görünen branşlar ve ligler. */
export function LeaguePicker({ hidden, onChange }: LeaguePickerProps) {
  const show = (ids: string[], open: boolean) => {
    const others = hidden.filter((id) => !ids.includes(id))
    onChange(open ? others : [...others, ...ids])
  }
  return (
    <section aria-label="Branşlar ve ligler">
      <h4 className="mb-2 text-sm font-semibold">Branşlar ve ligler</h4>
      <QueryState query={useSports()}>
        {({ data: { leagues } }) => (
          <div className="space-y-2">
            {SPORTS.map(({ id, label, icon: Icon }) => {
              const own = leagues.filter(({ sport }) => sport === id)
              const isOpen = own.some((league) => !hidden.includes(league.id))
              return (
                <div key={id} className="rounded-xl border bg-card-solid px-3 py-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Icon aria-hidden="true" className="size-4 text-primary" />
                    <span className="flex-1">{label}</span>
                    <Toggle
                      label={label}
                      checked={isOpen}
                      onChange={(open) => show(own.map((league) => league.id), open)}
                    />
                  </div>
                  {isOpen && own.length > 1 && (
                    <ul className="mt-2 space-y-2 border-t pt-2">
                      {own.map((league) => (
                        <li key={league.id} className="flex items-center justify-between gap-2 pl-6 text-sm">
                          {league.name}
                          <Toggle
                            label={league.name}
                            checked={!hidden.includes(league.id)}
                            onChange={(open) => show([league.id], open)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </QueryState>
    </section>
  )
}
