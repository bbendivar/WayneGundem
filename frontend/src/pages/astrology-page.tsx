import { BookOpen, Orbit } from 'lucide-react'
import { useState } from 'react'
import { PlanetMark } from '@/components/astrology/planet-card'
import { DailyReading, WeeklyReading, YearlyReading } from '@/components/astrology/readings'
import { SignPicker } from '@/components/astrology/sign-picker'
import { Block } from '@/components/shared/block'
import { ExternalLink } from '@/components/shared/external-link'
import { PageHeader } from '@/components/shared/page-header'
import { TabLinks } from '@/components/shared/tab-links'
import { useSettings } from '@/hooks/use-settings'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { PLANET_IDS, PLANETS, positionOf } from '@/utils/astrology'
import { columnLinks, ELEMENT_TONES, PERIODS, SIGNS, type Period, type Sign } from '@/utils/signs'
import { toneStyle } from '@/utils/tones'

const READINGS = { gunluk: DailyReading, haftalik: WeeklyReading, yillik: YearlyReading }

function SignHeader({ sign }: { sign: Sign }) {
  return (
    <div className="glass mb-4 flex items-center gap-4 rounded-[1.75rem] p-4 sm:p-5">
      <span
        aria-hidden="true"
        style={toneStyle(ELEMENT_TONES[sign.element])}
        className="tone-soft flex size-16 shrink-0 items-center justify-center rounded-full"
      >
        <sign.icon className="size-8" />
      </span>
      <div>
        <h2 className="text-2xl leading-tight font-extrabold">{sign.name}</h2>
        <p className="text-sm text-muted-foreground">
          {sign.dates} · {sign.element} grubu · Yöneticisi {sign.ruler}
        </p>
      </div>
    </div>
  )
}

function Columns({ sign, period }: { sign: Sign; period: Period }) {
  const label = PERIODS.find(({ id }) => id === period)?.label.toLocaleLowerCase('tr')
  return (
    <Block title="Astrologların yorumu" icon={BookOpen} tone="pink">
      <p className="mb-3 text-sm text-muted-foreground">
        Gazetelerin {sign.name} için {label} yorumu kendi sitelerinde açılır.
      </p>
      <ul className="flex flex-wrap gap-2">
        {columnLinks(sign.id, period).map(({ name, url }) => (
          <li key={name}>
            <ExternalLink
              href={url}
              className="block rounded-full border bg-card-solid px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary"
            >
              {name}
            </ExternalLink>
          </li>
        ))}
      </ul>
    </Block>
  )
}

function Sky({ now }: { now: Date }) {
  return (
    <Block title="Şu anda gökyüzü" icon={Orbit} tone="blue">
      <ul className="space-y-2.5">
        {PLANET_IDS.map((planet) => {
          const { sign, degree, retrograde } = positionOf(planet, now)
          return (
            <li key={planet} className="flex items-center gap-3 text-sm">
              <PlanetMark planet={planet} />
              <span className="flex-1 font-medium">{PLANETS[planet].name}</span>
              <span className="text-right text-muted-foreground">
                {sign.name} {degree}°{retrograde && <span className="block text-xs">geri harekette</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </Block>
  )
}

export function AstrologyPage() {
  const { settings } = useSettings()
  const { text } = useUrlFilters()
  const [now] = useState(() => new Date())
  const sign = SIGNS.find(({ id }) => id === settings.sign)
  const period = PERIODS.find(({ id }) => id === text('donem'))?.id ?? 'gunluk'
  const Reading = READINGS[period]
  return (
    <>
      <PageHeader title="Astroloji">
        Gezegenlerin gerçek konumundan hesaplanan genel burç yorumları. Eğlence içindir, bilimsel dayanağı yoktur.
      </PageHeader>
      <div className="glass mb-4 rounded-[1.75rem] p-4 sm:p-5">
        <SignPicker dates />
      </div>
      {sign && (
        <>
          <SignHeader sign={sign} />
          <TabLinks
            label="Dönem"
            tabs={PERIODS.map(({ id, label }) => ({ label, to: `/astroloji?donem=${id}`, active: id === period }))}
          />
        </>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          {sign ? (
            <Reading sign={sign.id} now={now} />
          ) : (
            <p className="glass rounded-[1.75rem] p-5 text-sm">
              Günlük, haftalık ve yıllık yorumunuz için yukarıdan burcunuzu seçin.
            </p>
          )}
        </div>
        <div className="space-y-4">
          {sign && <Columns sign={sign} period={period} />}
          <Sky now={now} />
        </div>
      </div>
    </>
  )
}
