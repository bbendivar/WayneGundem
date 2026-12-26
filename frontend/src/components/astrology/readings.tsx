import { CalendarRange, MoonStar, Orbit, Sparkles } from 'lucide-react'
import { Block } from '@/components/shared/block'
import {
  addDays,
  FAST,
  HOUSES,
  houseOf,
  moonPhaseOf,
  positionOf,
  signChanges,
  SLOW,
  startOfDay,
  weekDays,
  weekEvents,
  yearEvents,
  type PlanetId,
  type SkyEvent,
} from '@/utils/astrology'
import { formatDay, formatDayName, formatTime, toIstanbulDay } from '@/utils/format'
import { ELEMENT_TONES, type SignId } from '@/utils/signs'
import { toneStyle } from '@/utils/tones'
import { PlanetCard, PlanetMark } from './planet-card'

type ReadingProps = { sign: SignId; now: Date }

function Planets({ planets, sign, from, to }: { planets: PlanetId[]; sign: SignId; from: Date; to: Date }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {planets.map((planet) => (
        <PlanetCard key={planet} planet={planet} sign={sign} from={from} to={to} />
      ))}
    </ul>
  )
}

function Events({ events, sign, withTime }: { events: SkyEvent[]; sign: SignId; withTime: boolean }) {
  return (
    <ol className="space-y-3">
      {events.map((event) => {
        const day = toIstanbulDay(event.at)
        return (
          <li key={`${event.title}${event.at.getTime()}`} className="flex items-center gap-3">
            <PlanetMark planet={event.planet} />
            <div className="min-w-0">
              <h3 className="text-sm leading-snug font-semibold">{event.title}</h3>
              <p className="text-xs text-muted-foreground">
                <time dateTime={event.at.toISOString()}>
                  {withTime ? `${formatDayName(day)}, ${formatTime(event.at.toISOString())}` : formatDay(day)}
                </time>
                {' · sizin için: '}
                {HOUSES[houseOf(sign, event.sign)].title.toLocaleLowerCase('tr')}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Günün ana yorumu; ana sayfa kutusu da bunu gösterir. */
export function DayReading({ sign, now }: ReadingProps) {
  const moon = positionOf('moon', now)
  const house = HOUSES[houseOf(sign, moon.sign)]
  const next = signChanges('moon', now, addDays(startOfDay(now), 1))[0]
  return (
    <div>
      <h3 className="text-xl leading-tight font-bold">{house.title}</h3>
      <p className="mt-1.5">{house.day}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Ay {moon.sign.name} burcunda · {moonPhaseOf(now)}
        {next &&
          ` · ${formatTime(next.at.toISOString())} sonrası ${next.sign.name}, konu: ${HOUSES[houseOf(sign, next.sign)].title.toLocaleLowerCase('tr')}`}
      </p>
    </div>
  )
}

export function DailyReading({ sign, now }: ReadingProps) {
  return (
    <>
      <Block title="Bugün öne çıkan" icon={MoonStar} tone="violet">
        <DayReading sign={sign} now={now} />
      </Block>
      <Block title="Bugünün konuları" icon={Sparkles} tone="amber">
        <Planets planets={FAST} sign={sign} from={now} to={addDays(startOfDay(now), 1)} />
      </Block>
    </>
  )
}

export function WeeklyReading({ sign, now }: ReadingProps) {
  const from = startOfDay(now)
  const events = weekEvents(from)
  return (
    <>
      <Block title="Gün gün hafta" description="Ay’ın öğle saatindeki yerine göre." icon={MoonStar} tone="violet">
        <ol className="divide-y">
          {weekDays(from).map(({ days, sign: moon }) => {
            const house = HOUSES[houseOf(sign, moon)]
            return (
              <li key={days[0]} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  aria-hidden="true"
                  style={toneStyle(ELEMENT_TONES[moon.element])}
                  className="tone-soft flex size-10 shrink-0 items-center justify-center rounded-full"
                >
                  <moon.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {(days.length > 1 ? [days[0], days[days.length - 1]] : days)
                      .map((day) => formatDayName(day, now))
                      .join(' – ')}
                  </p>
                  <h3 className="leading-tight font-semibold">{house.title}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">{house.day}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </Block>
      <Block title="Haftanın konuları" icon={Sparkles} tone="amber">
        <Planets planets={FAST} sign={sign} from={from} to={addDays(from, 7)} />
      </Block>
      {events.length > 0 && (
        <Block title="Bu hafta gökyüzünde" icon={Orbit} tone="blue">
          <Events events={events} sign={sign} withTime />
        </Block>
      )}
    </>
  )
}

export function YearlyReading({ sign, now }: ReadingProps) {
  const from = startOfDay(now)
  return (
    <>
      <Block
        title="Önümüzdeki 12 ay"
        description="Yavaş ilerleyen gezegenler yılın ana konularını gösterir."
        icon={CalendarRange}
        tone="amber"
      >
        <Planets planets={SLOW} sign={sign} from={from} to={addDays(from, 365)} />
      </Block>
      <Block title="Yılın önemli tarihleri" icon={Orbit} tone="blue">
        <Events events={yearEvents(from)} sign={sign} withTime={false} />
      </Block>
    </>
  )
}
