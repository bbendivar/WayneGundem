import type { RateAlert } from '@/hooks/use-settings'
import type { Economy } from '@/types/api'

/** Ana sayfada seçilebilen kurlar; kodlar backend ile aynıdır. */
export const RATE_OPTIONS = [
  { code: 'XAU', name: 'Gram altın' },
  { code: 'XAG', name: 'Gram gümüş' },
  { code: 'USD', name: 'ABD doları' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'İngiliz sterlini' },
  { code: 'CHF', name: 'İsviçre frangı' },
  { code: 'SAR', name: 'Suudi riyali' },
  { code: 'JPY', name: 'Japon yeni' },
  { code: 'CAD', name: 'Kanada doları' },
  { code: 'AUD', name: 'Avustralya doları' },
]

export const RATE_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CHF: 'Fr',
  SAR: '﷼',
  CAD: 'C$',
  AUD: 'A$',
}

export const rateName = (code: string) =>
  RATE_OPTIONS.find((option) => option.code === code)?.name ?? code

/** Arayüzde gösterilen güncel TL değeri. */
export const rateValue = (economy: Economy, code: string) =>
  economy.metals.find(({ id }) => id === code)?.try_per_gram ??
  economy.rates.find((rate) => rate.code === code)?.selling ??
  null

/** Sınırını geçen alarmlar ve o andaki fiyat. */
export const reachedAlerts = (economy: Economy, alerts: RateAlert[]) =>
  alerts.flatMap((alert) => {
    const value = rateValue(economy, alert.code)
    if (value === null) return []
    const isReached = alert.direction === 'above' ? value >= alert.value : value <= alert.value
    return isReached ? [{ alert, value }] : []
  })

const isMetal = (code: string) => code.startsWith('XA')

export function pickRates(economy: Economy, codes: string[]): Economy {
  return {
    ...economy,
    rates: economy.rates.filter(({ code }) => codes.includes(code)),
    metals: economy.metals.filter(({ id }) => codes.includes(id)),
  }
}

/** Bölüm adı seçime uyar: yalnızca altın seçiliyse "Altın" yazar. */
export function ratesTitle(codes: string[]) {
  const hasCurrency = codes.some((code) => !isMetal(code))
  const metals = codes.filter(isMetal)
  if (metals.length === 0) return hasCurrency ? 'Döviz' : 'Döviz ve altın'
  const metalTitle = metals.length === 2 ? 'Altın ve gümüş' : metals[0] === 'XAU' ? 'Altın' : 'Gümüş'
  if (!hasCurrency) return metalTitle
  return metals.length === 2 ? 'Döviz, altın ve gümüş' : `Döviz ve ${metalTitle.toLocaleLowerCase('tr')}`
}

/** Gram fiyatı dolar kuruyla hesaplandığı için madenler TCMB'ye de bağlıdır. */
export const rateSourceIds = (codes: string[]) => [
  ...(codes.length > 0 ? ['tcmb'] : []),
  ...(codes.some(isMetal) ? ['gold_api'] : []),
]
