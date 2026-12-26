const TIME_ZONE = 'Europe/Istanbul'

const dateTimeFormat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
})
const shortDateTimeFormat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
})
const timeFormat = new Intl.DateTimeFormat('tr-TR', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: TIME_ZONE,
})
const isoDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })
const relativeFormat = new Intl.RelativeTimeFormat('tr-TR', { numeric: 'always' })

// "YYYY-MM-DD" değerleri saatsizdir; gün kaymasın diye UTC'de okunup UTC'de yazılır.
const dayFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('tr-TR', { ...options, timeZone: 'UTC' })
const fullDay = dayFormat({ day: 'numeric', month: 'long', year: 'numeric' })
const shortDay = dayFormat({ day: 'numeric', month: 'short' })
const weekday = dayFormat({ weekday: 'long' })
const shortWeekday = dayFormat({ weekday: 'short' })
const dayAndWeekday = dayFormat({ day: 'numeric', month: 'long', weekday: 'long' })
const month = dayFormat({ month: 'long', year: 'numeric' })

/** Türkiye saatine göre "14:05". */
export const formatTime = (iso: string) => timeFormat.format(new Date(iso))

const parseDay = (day: string) => new Date(`${day}T00:00:00Z`)

export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))
export const formatDay = (day: string) => fullDay.format(parseDay(day))
export const formatShortDay = (day: string) => shortDay.format(parseDay(day))
export const formatWeekday = (day: string) => weekday.format(parseDay(day))
export const formatShortWeekday = (day: string) => shortWeekday.format(parseDay(day))
export const formatMonth = (day: string) => month.format(parseDay(day))

/** Türkiye saatine göre YYYY-MM-DD. */
export const toIstanbulDay = (value: Date) => isoDayFormat.format(value)

/** Bugünse yalnızca saat, değilse gün ve saat. */
export function formatClock(iso: string, now = new Date()) {
  const value = new Date(iso)
  return toIstanbulDay(value) === toIstanbulDay(now)
    ? timeFormat.format(value)
    : shortDateTimeFormat.format(value)
}

/** "Bugün", "Dün" ya da "24 Aralık Perşembe". */
export function formatDayName(day: string, now = new Date()) {
  if (day === toIstanbulDay(now)) return 'Bugün'
  if (day === toIstanbulDay(new Date(now.getTime() - 24 * 60 * 60_000))) return 'Dün'
  return dayAndWeekday.format(parseDay(day))
}

/** Son 24 saat için "3 saat önce", daha eskisi için tarih. */
export function formatRelative(iso: string, now = new Date()) {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000)
  if (minutes < 0 || minutes >= 24 * 60) return shortDateTimeFormat.format(new Date(iso))
  if (minutes < 1) return 'az önce'
  if (minutes < 60) return relativeFormat.format(-minutes, 'minute')
  return relativeFormat.format(-Math.floor(minutes / 60), 'hour')
}

const todayFormat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  weekday: 'long',
  timeZone: TIME_ZONE,
})
export const formatToday = (now = new Date()) => todayFormat.format(now)

export const formatNumber = (value: number, digits = 2) =>
  value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const compactFormat = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 })
/** 1048576 → "1 Mn", 44244 → "44,2 B" */
export const formatCompact = (value: number) => compactFormat.format(value)

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(amount)
  } catch {
    // Intl'in tanımadığı para birimi kodu
    return `${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2 }).format(amount)} ${currency}`
  }
}
