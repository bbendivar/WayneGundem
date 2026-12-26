import {
  ZodiacAquarius,
  ZodiacAries,
  ZodiacCancer,
  ZodiacCapricorn,
  ZodiacGemini,
  ZodiacLeo,
  ZodiacLibra,
  ZodiacPisces,
  ZodiacSagittarius,
  ZodiacScorpio,
  ZodiacTaurus,
  ZodiacVirgo,
  type LucideIcon,
} from 'lucide-react'
import type { Tone } from './tones'

export const SIGN_IDS = [
  'koc', 'boga', 'ikizler', 'yengec', 'aslan', 'basak', 'terazi', 'akrep', 'yay', 'oglak', 'kova', 'balik',
] as const
export type SignId = (typeof SIGN_IDS)[number]

export type Sign = {
  id: SignId
  name: string
  icon: LucideIcon
  dates: string
  element: 'Ateş' | 'Toprak' | 'Hava' | 'Su'
  ruler: string
}

/** Koç'tan başlayarak burçlar kuşağı sırasıyla; dizideki yeri, gökyüzündeki 30 derecelik dilimidir. */
export const SIGNS: Sign[] = [
  { id: 'koc', name: 'Koç', icon: ZodiacAries, dates: '21 Mart – 19 Nisan', element: 'Ateş', ruler: 'Mars' },
  { id: 'boga', name: 'Boğa', icon: ZodiacTaurus, dates: '20 Nisan – 20 Mayıs', element: 'Toprak', ruler: 'Venüs' },
  { id: 'ikizler', name: 'İkizler', icon: ZodiacGemini, dates: '21 Mayıs – 20 Haziran', element: 'Hava', ruler: 'Merkür' },
  { id: 'yengec', name: 'Yengeç', icon: ZodiacCancer, dates: '21 Haziran – 22 Temmuz', element: 'Su', ruler: 'Ay' },
  { id: 'aslan', name: 'Aslan', icon: ZodiacLeo, dates: '23 Temmuz – 22 Ağustos', element: 'Ateş', ruler: 'Güneş' },
  { id: 'basak', name: 'Başak', icon: ZodiacVirgo, dates: '23 Ağustos – 22 Eylül', element: 'Toprak', ruler: 'Merkür' },
  { id: 'terazi', name: 'Terazi', icon: ZodiacLibra, dates: '23 Eylül – 22 Ekim', element: 'Hava', ruler: 'Venüs' },
  { id: 'akrep', name: 'Akrep', icon: ZodiacScorpio, dates: '23 Ekim – 21 Kasım', element: 'Su', ruler: 'Mars ve Plüton' },
  { id: 'yay', name: 'Yay', icon: ZodiacSagittarius, dates: '22 Kasım – 21 Aralık', element: 'Ateş', ruler: 'Jüpiter' },
  { id: 'oglak', name: 'Oğlak', icon: ZodiacCapricorn, dates: '22 Aralık – 19 Ocak', element: 'Toprak', ruler: 'Satürn' },
  { id: 'kova', name: 'Kova', icon: ZodiacAquarius, dates: '20 Ocak – 18 Şubat', element: 'Hava', ruler: 'Satürn ve Uranüs' },
  { id: 'balik', name: 'Balık', icon: ZodiacPisces, dates: '19 Şubat – 20 Mart', element: 'Su', ruler: 'Jüpiter ve Neptün' },
]

export const ELEMENT_TONES: Record<Sign['element'], Tone> = {
  Ateş: 'red',
  Toprak: 'green',
  Hava: 'amber',
  Su: 'blue',
}

export const PERIODS = [
  { id: 'gunluk', label: 'Günlük' },
  { id: 'haftalik', label: 'Haftalık' },
  { id: 'yillik', label: 'Yıllık' },
] as const
export type Period = (typeof PERIODS)[number]['id']

/** Astrologların yazdığı yorumlar. İki site de kopyalamayı yasakladığı için yalnızca bağlantı verilir. */
export const columnLinks = (sign: SignId, period: Period) => [
  { name: 'Milliyet', url: `https://www.milliyet.com.tr/pembenar/astroloji/${sign}-burcu-${period}-yorum/` },
  {
    name: 'Hürriyet',
    url: `https://www.hurriyet.com.tr/mahmure/astroloji/${sign}-burcu${period === 'gunluk' ? '' : `-${period}-yorum`}/`,
  },
]
