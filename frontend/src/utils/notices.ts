import type { RateAlert, NotifySettings } from '@/hooks/use-settings'
import type { Earthquake, Economy, Giveaway, Sports } from '@/types/api'
import { formatClock, formatMoney, formatNumber, toIstanbulDay } from './format'
import { rateName, reachedAlerts } from './rates'
import { upcomingOf } from './sports'
import { isSameClub } from './teams'

/** Aynı `id` ikinci kez bildirilmez. */
export type Notice = { id: string; title: string; body: string; path: string }

type NoticeInput = {
  notify: NotifySettings
  team: string | null
  alerts: RateAlert[]
  sports?: Sports
  economy?: Economy
  giveaways?: Giveaway[]
  quakes?: Earthquake[]
}

const MINUTE = 60_000
/** Site geç açıldıysa eski depremler bildirilmez. */
const QUAKE_WINDOW = 60 * MINUTE

export const giveawayId = ({ id }: Giveaway) => `oyun:${id}`

export function noticesOf(input: NoticeInput, now = new Date()): Notice[] {
  const { notify, team, alerts, sports, economy, giveaways = [], quakes = [] } = input
  const notices: Notice[] = []

  if (notify.match && team && sports) {
    for (const match of upcomingOf(sports.leagues)) {
      const { home, away, league, starts_at } = match
      const left = Date.parse(starts_at) - now.getTime()
      const isSoon = match.status === 'scheduled' && left > 0 && left <= notify.minutes * MINUTE
      if (!isSoon || !(isSameClub(home.name, team) || isSameClub(away.name, team))) continue
      notices.push({
        // Maç ertelenirse yeni saati için yeniden bildirilir.
        id: `mac:${match.id}:${starts_at}`,
        title: `${home.name} - ${away.name}`,
        body: [`${Math.ceil(left / MINUTE)} dakika sonra başlıyor (${formatClock(starts_at, now)})`, league.name, ...league.broadcasters].join(' · '),
        path: '/spor',
      })
    }
  }
  if (notify.rates && economy) {
    for (const { alert, value } of reachedAlerts(economy, alerts)) {
      notices.push({
        id: `kur:${alert.code}:${alert.direction}:${alert.value}:${toIstanbulDay(now)}`,
        title: `${rateName(alert.code)} ${formatMoney(value, 'TRY')}`,
        body: `${formatMoney(alert.value, 'TRY')} sınırının ${alert.direction === 'above' ? 'üstünde' : 'altında'}.`,
        path: '/ekonomi',
      })
    }
  }
  if (notify.giveaways) {
    for (const item of giveaways.filter(({ status }) => status === 'active')) {
      notices.push({
        id: giveawayId(item),
        title: `Ücretsiz oyun: ${item.title}`,
        body: item.ends_at ? `${item.platform} · Bitiş: ${formatClock(item.ends_at, now)}` : item.platform,
        path: '/oyunlar?tab=ucretsiz',
      })
    }
  }
  if (notify.quakes) {
    for (const quake of quakes) {
      const age = now.getTime() - Date.parse(quake.occurred_at)
      if (quake.magnitude < notify.quakeMagnitude || age > QUAKE_WINDOW) continue
      notices.push({
        id: `deprem:${quake.id}`,
        title: `${formatNumber(quake.magnitude, 1)} büyüklüğünde deprem`,
        body: `${quake.place} · ${formatClock(quake.occurred_at, now)}`,
        path: '/depremler',
      })
    }
  }
  return notices
}

const SEEN_KEY = 'gundem-bildirilen'
const MAX_SEEN = 500

/** Daha önce bildirilenlerin kimlikleri. */
export function readSeen(storage: Storage): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(SEEN_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function addSeen(storage: Storage, ids: string[]) {
  const seen = [...new Set([...readSeen(storage), ...ids])]
  try {
    storage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-MAX_SEEN)))
  } catch {
    // Depolama kapalıysa bildirim yalnızca bu sayfa açıkken tekrarlanmaz (tarayıcı `tag` ile birleştirir).
  }
}
