import type { Giveaway } from '@/types/api'
import { formatDateTime } from './format'

export function giveawayPeriod(item: Giveaway) {
  if (item.status === 'upcoming' && item.starts_at) {
    return `Başlangıç: ${formatDateTime(item.starts_at)}`
  }
  return item.ends_at ? `Bitiş: ${formatDateTime(item.ends_at)}` : 'Bitiş tarihi belirtilmemiş'
}
