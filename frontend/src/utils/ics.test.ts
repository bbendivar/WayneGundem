import { expect, it } from 'vitest'
import { match } from '@/test/fixtures'
import type { Race } from '@/types/api'
import { matchEntry, raceEntry, toIcs } from './ics'
import type { Fixture } from './sports'

const now = new Date('2026-12-26T09:00:00Z')
const league = { name: 'Süper Lig', broadcasters: ['beIN SPORTS'] }

it('maçı iki saatlik takvim kaydına çevirir', () => {
  const lines = toIcs(matchEntry({ ...match, league } as Fixture), now).split('\r\n')
  expect(lines).toContain('DTSTART:20990115T170000Z')
  expect(lines).toContain('DTEND:20990115T190000Z')
  expect(lines).toContain('SUMMARY:Gaziantep - Galatasaray')
  expect(lines).toContain('DESCRIPTION:Süper Lig\\nYayıncı: beIN SPORTS')
})

it('bütün günlük kayıtta bitiş ertesi gündür', () => {
  const ics = toIcs({ id: 'a', title: 'Bayram', start: '2026-12-30', end: '2026-12-31' }, now)
  expect(ics).toContain('DTSTART;VALUE=DATE:20261230\r\n')
  expect(ics).toContain('DTEND;VALUE=DATE:20270101\r\n')
})

it('saati açıklanmayan yarış bütün gün sayılır', () => {
  const race = { round: 1, name: 'Avustralya', circuit: 'Albert Park', city: 'Melbourne', date: '2027-03-07', starts_at: null, url: null }
  expect(raceEntry(race as Race, 2027)).toMatchObject({ start: '2027-03-07', end: '2027-03-07' })
})

it('özel karakterleri kaçırır, uzun satırı 75 baytta böler', () => {
  const title = 'Ş'.repeat(80)
  const ics = toIcs({ id: 'a', title: `a;b,c ${title}`, start: '2026-12-30', end: '2026-12-30' }, now)
  expect(ics).toContain('SUMMARY:a\\;b\\,c ')
  const bytes = ics.split('\r\n').map((line) => new TextEncoder().encode(line).length)
  expect(Math.max(...bytes)).toBeLessThanOrEqual(75)
  expect(ics.replaceAll('\r\n ', '')).toContain(title)
})
