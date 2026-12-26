import { HOUSES, houseOf, PLANETS, positionOf, staysOf, type PlanetId } from '@/utils/astrology'
import { formatShortDay, toIstanbulDay } from '@/utils/format'
import type { SignId } from '@/utils/signs'
import { toneStyle, type Tone } from '@/utils/tones'

export const PLANET_TONES: Record<PlanetId, Tone> = {
  sun: 'amber',
  moon: 'slate',
  mercury: 'teal',
  venus: 'pink',
  mars: 'red',
  jupiter: 'orange',
  saturn: 'slate',
  uranus: 'blue',
  neptune: 'violet',
  pluto: 'red',
}

/** U+FE0E: işletim sistemi simgeyi renkli emojiye çevirmesin. */
export function PlanetMark({ planet }: { planet: PlanetId }) {
  return (
    <span
      aria-hidden="true"
      style={toneStyle(PLANET_TONES[planet])}
      className="tone-soft flex size-10 shrink-0 items-center justify-center rounded-full text-xl leading-none"
    >
      {`${PLANETS[planet].glyph}\uFE0E`}
    </span>
  )
}

type PlanetCardProps = { planet: PlanetId; sign: SignId; from: Date; to: Date }

/** Gezegenin seçilen burç için ne anlattığı; süre içinde burç değiştirirse her dönem ayrı yazar. */
export function PlanetCard({ planet, sign, from, to }: PlanetCardProps) {
  const { name, about, lead } = PLANETS[planet]
  const stays = staysOf(planet, from, to)
  return (
    <li className="flex gap-3 rounded-2xl bg-secondary p-3.5">
      <PlanetMark planet={planet} />
      <div className="min-w-0 flex-1">
        <h3 className="leading-tight font-bold">{about}</h3>
        <p className="text-xs text-muted-foreground">
          {name}
          {stays.length === 1 && ` ${stays[0].sign.name} burcunda`}
          {positionOf(planet, from).retrograde && ' · geri harekette'}
        </p>
        <p className="mt-1.5 text-sm">{lead}:</p>
        <ul className="text-sm">
          {stays.map((stay) => (
            <li key={stay.from.getTime()} className="mt-0.5">
              {stays.length > 1 && (
                <span className="text-xs font-semibold text-muted-foreground">
                  {formatShortDay(toIstanbulDay(stay.from))} – {formatShortDay(toIstanbulDay(stay.to))} ({stay.sign.name}):{' '}
                </span>
              )}
              <strong className="font-semibold">{HOUSES[houseOf(sign, stay.sign)].topic}</strong>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}
