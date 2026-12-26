import { expect, it } from 'vitest'
import { houseOf, isRetrograde, longitudeOf, moonPhaseOf, positionOf, signChanges, startOfDay, weekDays, yearEvents } from './astrology'
import { SIGNS } from './signs'

const minutesApart = (a: Date, b: string) => Math.abs(a.getTime() - Date.parse(b)) / 60_000

it('Ay’ın burç değiştirdiği anı yayımlanan saatle aynı bulur', () => {
  // Milliyet, 26 Aralık 2026: "Saat 00.12 itibarıyla Aslan burcuna geçen Ay".
  const [change] = signChanges('moon', new Date('2026-12-25T12:00:00Z'), new Date('2026-12-26T12:00:00Z'))
  expect(change.sign.name).toBe('Aslan')
  expect(minutesApart(change.at, '2026-12-26T00:12:00+03:00')).toBeLessThan(2)
})

it('gezegenler arası açıyı yayımlanan saatte bulur', () => {
  // Aynı yazı: Ay ve Neptün üçgeni (120°) 02.51'de kesinleşiyor.
  const at = new Date('2026-12-26T02:51:00+03:00')
  const angle = (longitudeOf('moon', at) - longitudeOf('neptune', at) + 360) % 360
  expect(Math.abs(angle - 120)).toBeLessThan(0.05)
})

it('gündönümü ve ekinoksta Güneş burç değiştirir', () => {
  const [spring] = signChanges('sun', new Date('2026-03-15T00:00:00Z'), new Date('2026-03-25T00:00:00Z'))
  expect(spring.sign.name).toBe('Koç')
  expect(minutesApart(spring.at, '2026-03-20T14:46:00Z')).toBeLessThan(2)
})

it('geri hareketi ve ay evresini tanır', () => {
  // Merkür 2025'te 15 Mart - 7 Nisan arasında geri gitti.
  expect(isRetrograde('mercury', new Date('2025-03-25T00:00:00Z'))).toBe(true)
  expect(isRetrograde('mercury', new Date('2025-05-01T00:00:00Z'))).toBe(false)
  // 14 Mart 2025 tam Ay tutulması dolunaydadır.
  expect(moonPhaseOf(new Date('2025-03-14T06:55:00Z'))).toBe('Dolunay')
  expect(positionOf('moon', new Date('2025-03-14T06:55:00Z')).sign.name).toBe('Başak')
})

it('evi seçilen burçtan sayar', () => {
  expect(houseOf('koc', SIGNS[4])).toBe(4)
  expect(houseOf('aslan', SIGNS[4])).toBe(0)
  expect(houseOf('balik', SIGNS[0])).toBe(1)
})

it('hafta yedi gündür, yıl olayları sıralıdır', () => {
  const from = startOfDay(new Date('2026-12-26T21:30:00Z'))
  expect(from.toISOString()).toBe('2026-12-26T21:00:00.000Z')
  expect(weekDays(from).flatMap(({ days }) => days)).toEqual([
    '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
  ])
  const times = yearEvents(from).map(({ at }) => at.getTime())
  expect(times.length).toBeGreaterThan(10)
  expect(times).toEqual([...times].sort((a, b) => a - b))
})
