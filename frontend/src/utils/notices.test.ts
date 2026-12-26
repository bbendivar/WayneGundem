import { beforeEach, expect, it } from 'vitest'
import type { NotifySettings, RateAlert } from '@/hooks/use-settings'
import { economy, giveaway, match, sports } from '@/test/fixtures'
import type { Earthquake, Economy, Sports } from '@/types/api'
import { addSeen, noticesOf, readSeen } from './notices'

const notify: NotifySettings = {
  enabled: true, match: true, minutes: 30, rates: true, giveaways: true, quakes: true, quakeMagnitude: 4.5,
}
const quake = (id: string, magnitude: number, occurred_at: string): Earthquake => ({
  id, magnitude, occurred_at, place: 'Sındırgı (Balıkesir)', depth_km: 7, latitude: 39, longitude: 28,
})
const alert = (direction: RateAlert['direction'], value: number) => ({ code: 'XAU', direction, value }) as RateAlert
const input = { notify, team: 'Galatasaray', alerts: [], sports: sports as Sports, economy: economy as Economy }
const ids = (...args: Parameters<typeof noticesOf>) => noticesOf(...args).map(({ id }) => id)

beforeEach(() => localStorage.clear())

it('takımın maçını yalnızca seçilen süre içinde bildirir', () => {
  expect(ids(input, new Date('2099-01-15T16:29:00Z'))).toEqual([])
  const [notice] = noticesOf(input, new Date('2099-01-15T16:30:00Z'))
  expect(notice.id).toBe(`mac:m1:${match.starts_at}`)
  expect(notice.body).toContain('30 dakika sonra')
  expect(ids(input, new Date('2099-01-15T17:00:00Z'))).toEqual([])
  expect(ids({ ...input, team: 'Fenerbahçe' }, new Date('2099-01-15T16:30:00Z'))).toEqual([])
})

it('sınırını geçen kuru, açık kampanyayı ve yeni büyük depremi bildirir', () => {
  const now = new Date('2026-12-26T12:00:00Z')
  const all = {
    ...input,
    alerts: [alert('above', 6000), alert('below', 6000)],
    giveaways: [giveaway],
    quakes: [
      quake('yeni', 4.6, '2026-12-26T11:50:00Z'),
      quake('kucuk', 4.4, '2026-12-26T11:50:00Z'),
      quake('eski', 6, '2026-12-26T10:00:00Z'),
    ],
  }
  expect(ids(all, now)).toEqual(['kur:XAU:above:6000:2026-12-26', 'oyun:g1', 'deprem:yeni'])
  const off = { ...notify, rates: false, giveaways: false, quakes: false }
  expect(ids({ ...all, notify: off }, now)).toEqual([])
})

it('bildirilenleri hatırlar, bozuk kaydı yok sayar', () => {
  addSeen(localStorage, ['a'])
  addSeen(localStorage, ['a', 'b'])
  expect(readSeen(localStorage)).toEqual(['a', 'b'])
  localStorage.setItem('gundem-bildirilen', '{')
  expect(readSeen(localStorage)).toEqual([])
})
