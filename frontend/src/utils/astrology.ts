import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MoonPhase,
  NextMoonQuarter,
  SearchMoonQuarter,
  SunPosition,
} from 'astronomy-engine'
import { toIstanbulDay } from './format'
import { SIGNS, type Sign, type SignId } from './signs'

/**
 * Gezegenlerin gökyüzündeki gerçek konumu; internetten veri alınmaz. Yorumlar, gezegenin seçilen
 * burca göre kaçıncı evde olduğuna bağlı geleneksel anlamlardır (güneş burcu evleri).
 */
export const PLANETS = {
  sun: { name: 'Güneş', glyph: '☉', body: Body.Sun, about: 'Öncelikler', lead: 'Dikkatinizin toplandığı alan' },
  moon: { name: 'Ay', glyph: '☽', body: Body.Moon, about: 'Ruh hâli', lead: 'Duygularınızın yöneldiği alan' },
  mercury: { name: 'Merkür', glyph: '☿', body: Body.Mercury, about: 'İletişim', lead: 'Konuşma, haber ve kararların alanı' },
  venus: { name: 'Venüs', glyph: '♀', body: Body.Venus, about: 'Aşk ve para', lead: 'Sevgi, keyif ve kazancın alanı' },
  mars: { name: 'Mars', glyph: '♂', body: Body.Mars, about: 'Enerji', lead: 'Çabanızın ve sabırsızlığınızın alanı' },
  jupiter: { name: 'Jüpiter', glyph: '♃', body: Body.Jupiter, about: 'Şans ve büyüme', lead: 'Kapıların açılabileceği alan' },
  saturn: { name: 'Satürn', glyph: '♄', body: Body.Saturn, about: 'Sorumluluk', lead: 'Emek ve sabır isteyen alan' },
  uranus: { name: 'Uranüs', glyph: '♅', body: Body.Uranus, about: 'Değişim', lead: 'Beklenmedik yeniliklerin alanı' },
  neptune: { name: 'Neptün', glyph: '♆', body: Body.Neptune, about: 'Hayaller', lead: 'İlham ve belirsizliğin alanı' },
  pluto: { name: 'Plüton', glyph: '♇', body: Body.Pluto, about: 'Dönüşüm', lead: 'Kökten değişimin alanı' },
} as const
export type PlanetId = keyof typeof PLANETS
export const PLANET_IDS = Object.keys(PLANETS) as PlanetId[]
export const FAST: PlanetId[] = ['sun', 'mercury', 'venus', 'mars']
export const SLOW: PlanetId[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']

/** Evler: konu ve Ay o evdeyken günün yorumu. */
export const HOUSES = [
  { title: 'Kendiniz', topic: 'kişiliğiniz, görünüşünüz ve yeni başlangıçlar', day: 'Gün sizin etrafınızda dönüyor. Ne istediğinizi açıkça söylemek ve kendinize vakit ayırmak iyi gelir.' },
  { title: 'Para', topic: 'gelir, harcama ve değer verdikleriniz', day: 'Güvende hissetmek önemli. Bütçenize bakın, anlık alışverişi yarına bırakın.' },
  { title: 'İletişim', topic: 'yakın çevre, kardeşler, kısa yollar ve öğrenme', day: 'Mesajlar ve kısa görüşmeler çoğalabilir. Merak ettiğinizi sorun, yarım kalan konuşmayı tamamlayın.' },
  { title: 'Ev ve aile', topic: 'ev, aile ve kökler', day: 'Kalabalıktan çok eviniz iyi gelir. Aileden biriyle konuşmak ya da evi düzenlemek sizi rahatlatır.' },
  { title: 'Aşk ve keyif', topic: 'aşk, çocuklar, hobiler ve yaratıcılık', day: 'Eğlenceye ve sevgiye açık bir gün. Hoşunuza giden bir şeye yer açın, duygunuzu saklamayın.' },
  { title: 'İş ve sağlık', topic: 'günlük düzen, iş yükü ve sağlık alışkanlıkları', day: 'Küçük işleri toparlama günü. Listeyi kısa tutun, yemek ve uyku düzeninizi aksatmayın.' },
  { title: 'İlişkiler', topic: 'eş, ortak ve birebir ilişkiler', day: 'Karşınızdakinin ne istediği öne çıkıyor. Dinlemek ve orta yolu aramak işinizi kolaylaştırır.' },
  { title: 'Paylaşım', topic: 'ortak para, borç, güven ve derin bağlar', day: 'Duygular yoğunlaşabilir. Ortak hesapları netleştirin, güvenmediğiniz konuda acele etmeyin.' },
  { title: 'Ufuklar', topic: 'yolculuk, eğitim ve inançlar', day: 'Alışılmışın dışına çıkmak iyi gelir. Yeni bir konu okuyun ya da bir yolculuk planlayın.' },
  { title: 'Kariyer', topic: 'meslek, hedefler ve toplum içindeki yeriniz', day: 'Yaptıklarınız göz önünde. Bir hedefiniz için somut bir adım atın, sözünüzü tutun.' },
  { title: 'Arkadaşlar', topic: 'arkadaşlar, topluluklar ve gelecek planları', day: 'Birlikte yapılan işler öne çıkıyor. Bir arkadaşınızı arayın, fikrinizi grupla paylaşın.' },
  { title: 'İç dünya', topic: 'dinlenme, yalnızlık ve sezgiler', day: 'Yavaşlamak için iyi bir gün. Yalnız kalmaya izin verin, büyük kararları biraz erteleyin.' },
] as const

const DAY = 24 * 60 * 60_000
/** Ay iki buçuk günde burç değiştirir; ötekiler için daha seyrek bakmak yeter. */
const STEP: Partial<Record<PlanetId, number>> = { moon: DAY / 4, jupiter: 2 * DAY, saturn: 2 * DAY, uranus: 2 * DAY, neptune: 2 * DAY, pluto: 2 * DAY }

export function longitudeOf(planet: PlanetId, at: Date) {
  if (planet === 'sun') return SunPosition(at).elon
  if (planet === 'moon') return EclipticGeoMoon(at).lon
  return Ecliptic(GeoVector(PLANETS[planet].body, at, true)).elon
}

const signIndex = (planet: PlanetId, at: Date) => Math.floor(longitudeOf(planet, at) / 30) % 12

/** Dünya'dan bakınca gezegenin geriye gidiyor görünmesi. */
export function isRetrograde(planet: PlanetId, at: Date) {
  if (planet === 'sun' || planet === 'moon') return false
  const half = DAY / 2
  const before = longitudeOf(planet, new Date(at.getTime() - half))
  const after = longitudeOf(planet, new Date(at.getTime() + half))
  return ((after - before + 540) % 360) - 180 < 0
}

export const positionOf = (planet: PlanetId, at: Date) => ({
  sign: SIGNS[signIndex(planet, at)],
  degree: Math.floor(longitudeOf(planet, at) % 30),
  retrograde: isRetrograde(planet, at),
})

/** Gezegenin bulunduğu burç, seçilen burçtan sayınca kaçıncı evdir (0-11). */
export function houseOf(sign: SignId, planetSign: Sign) {
  const index = (id: SignId) => SIGNS.findIndex((other) => other.id === id)
  return (index(planetSign.id) - index(sign) + 12) % 12
}

/** Değerin değiştiği anları bulur; aralık adım adım taranır, an yarıya bölerek daraltılır. */
function changes<T>(value: (at: Date) => T, from: Date, to: Date, step: number) {
  const found: { at: Date; value: T }[] = []
  let low = from.getTime()
  let current = value(from)
  while (low < to.getTime()) {
    const high = Math.min(low + step, to.getTime())
    const next = value(new Date(high))
    if (next !== current) {
      let [a, b] = [low, high]
      while (b - a > 30_000) {
        const middle = (a + b) / 2
        if (value(new Date(middle)) === current) a = middle
        else b = middle
      }
      found.push({ at: new Date(b), value: next })
      current = next
    }
    low = high
  }
  return found
}

export const signChanges = (planet: PlanetId, from: Date, to: Date) =>
  changes((at) => signIndex(planet, at), from, to, STEP[planet] ?? DAY).map(({ at, value }) => ({
    at,
    sign: SIGNS[value],
  }))

/** Gezegenin aralık boyunca bulunduğu burçlar, sırasıyla. */
export function staysOf(planet: PlanetId, from: Date, to: Date) {
  const moves = signChanges(planet, from, to)
  return [{ at: from, sign: positionOf(planet, from).sign }, ...moves].map((stay, index) => ({
    sign: stay.sign,
    from: stay.at,
    to: moves[index]?.at ?? to,
  }))
}

const QUARTERS = ['Yeni ay', 'İlk dördün', 'Dolunay', 'Son dördün'] as const
const PHASES = ['Yeni ay', 'Büyüyen hilal', 'İlk dördün', 'Büyüyen ay', 'Dolunay', 'Küçülen ay', 'Son dördün', 'Küçülen hilal'] as const
export const moonPhaseOf = (at: Date) => PHASES[Math.round(MoonPhase(at) / 45) % 8]

export type SkyEvent = { at: Date; planet: PlanetId; title: string; sign: Sign }

/** Ay'ın dört evresi. */
function moonEvents(from: Date, to: Date): SkyEvent[] {
  const events: SkyEvent[] = []
  for (let quarter = SearchMoonQuarter(from); quarter.time.date < to; quarter = NextMoonQuarter(quarter)) {
    const at = quarter.time.date
    const { sign } = positionOf('moon', at)
    events.push({ at, planet: 'moon', title: `${QUARTERS[quarter.quarter]}, ${sign.name} burcunda`, sign })
  }
  return events
}

const planetEvents = (planets: PlanetId[], from: Date, to: Date): SkyEvent[] =>
  planets.flatMap((planet) => {
    const { name } = PLANETS[planet]
    const moves = signChanges(planet, from, to).map(({ at, sign }) => ({
      at, planet, sign, title: `${name} ${sign.name} burcuna geçiyor`,
    }))
    if (planet === 'sun') return moves
    const turns = changes((at) => isRetrograde(planet, at), from, to, 2 * DAY).map(({ at, value }) => ({
      at, planet, sign: positionOf(planet, at).sign, title: value ? `${name} geri harekete başlıyor` : `${name} yeniden ileri gidiyor`,
    }))
    return [...moves, ...turns]
  })

const inOrder = (events: SkyEvent[]) => events.sort((a, b) => a.at.getTime() - b.at.getTime())

/** Türkiye'de günün başlangıcı (2016'dan beri hep UTC+3). */
export const startOfDay = (now: Date) => new Date(`${toIstanbulDay(now)}T00:00:00+03:00`)
export const addDays = (at: Date, days: number) => new Date(at.getTime() + days * DAY)

export const weekEvents = (from: Date) => {
  const to = addDays(from, 7)
  return inOrder([...moonEvents(from, to), ...planetEvents([...FAST, ...SLOW], from, to)])
}
/** Yılda çok sayıda olan geçişler listeyi boğmasın diye yalnızca ağır gezegenler ve geri hareketler. */
export const yearEvents = (from: Date) => {
  const to = addDays(from, 365)
  const quick = planetEvents(['mercury', 'venus', 'mars'], from, to).filter(({ title }) => !title.endsWith('geçiyor'))
  return inOrder([...quick, ...planetEvents(SLOW, from, to)])
}

/** Önümüzdeki yedi günde Ay'ın öğle saatindeki burcu; aynı burçta geçen günler birleşir. */
export function weekDays(from: Date) {
  const groups: { days: string[]; sign: Sign }[] = []
  for (let index = 0; index < 7; index++) {
    const noon = new Date(addDays(from, index).getTime() + DAY / 2)
    const { sign } = positionOf('moon', noon)
    const last = groups.at(-1)
    if (last?.sign === sign) last.days.push(toIstanbulDay(noon))
    else groups.push({ days: [toIstanbulDay(noon)], sign })
  }
  return groups
}
