import type { Race } from '@/types/api'
import type { Fixture } from './sports'

export type CalendarEntry = {
  id: string
  title: string
  /** Saatliyse ISO zaman, bütün günse YYYY-MM-DD. */
  start: string
  /** Bütün günlük kayıtlarda son gün (dahil); saatlilerde bitiş zamanı. */
  end: string
  location?: string
  url?: string
  notes?: string
}

const isDay = (value: string) => value.length === 10
const DAY_MS = 24 * 60 * 60_000
const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
const compactDay = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '')

const escape = (text: string) =>
  text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, '\\n')

/** RFC 5545: satır en çok 75 bayttır, devamı boşlukla başlar. */
function fold(line: string) {
  const encoder = new TextEncoder()
  const parts = ['']
  let size = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (size + bytes > 73) {
      parts.push('')
      size = 0
    }
    parts[parts.length - 1] += char
    size += bytes
  }
  return parts.join('\r\n ')
}

/** Telefon ve bilgisayar takvimlerinin açtığı dosya. */
export function toIcs(entry: CalendarEntry, now = new Date()) {
  const { id, title, start, end, location, url, notes } = entry
  const times = isDay(start)
    ? [
        `DTSTART;VALUE=DATE:${compactDay(new Date(start))}`,
        // Bitiş günü dahil değildir.
        `DTEND;VALUE=DATE:${compactDay(new Date(Date.parse(end) + DAY_MS))}`,
      ]
    : [`DTSTART:${stamp(new Date(start))}`, `DTEND:${stamp(new Date(end))}`]
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GUNDEM//TR',
    'BEGIN:VEVENT',
    `UID:${escape(id)}@gundem`,
    `DTSTAMP:${stamp(now)}`,
    ...times,
    `SUMMARY:${escape(title)}`,
    ...(location ? [`LOCATION:${escape(location)}`] : []),
    ...(notes ? [`DESCRIPTION:${escape(notes)}`] : []),
    ...(url ? [`URL:${url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}

const after = (iso: string, hours: number) =>
  new Date(Date.parse(iso) + hours * 60 * 60_000).toISOString()

/** Bitiş saati kaynakta yoktur; takvimde iki saatlik yer tutar. */
export const matchEntry = ({ id, home, away, league, starts_at, venue, url }: Fixture): CalendarEntry => ({
  id: `mac-${id}`,
  title: `${home.name} - ${away.name}`,
  start: starts_at,
  end: after(starts_at, 2),
  location: venue ?? undefined,
  notes: [league.name, league.broadcasters.length > 0 && `Yayıncı: ${league.broadcasters.join(', ')}`]
    .filter(Boolean)
    .join('\n'),
  url,
})

export const raceEntry = (race: Race, season: number): CalendarEntry => ({
  id: `f1-${season}-${race.round}`,
  title: `F1: ${race.name}`,
  start: race.starts_at ?? race.date,
  end: race.starts_at ? after(race.starts_at, 2) : race.date,
  location: `${race.circuit}, ${race.city}`,
  url: race.url ?? undefined,
})
