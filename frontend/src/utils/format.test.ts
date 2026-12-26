import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDay,
  formatMoney,
  formatMonth,
  formatRelative,
  toIstanbulDay,
} from './format'

const now = new Date('2026-12-26T12:00:00Z')

describe('tarih', () => {
  it('gün değerlerini kaydırmadan Türkçe yazar', () => {
    expect(formatDay('2027-01-01')).toBe('1 Ocak 2027')
    expect(formatMonth('2027-02-28')).toBe('Şubat 2027')
  })

  it('İstanbul saatini kullanır', () => {
    expect(formatClock('2026-12-26T09:05:00Z', now)).toBe('12:05')
    expect(formatClock('2026-12-24T22:30:00Z', now)).toMatch(/^25 Ara.* 01:30$/)
    expect(toIstanbulDay(new Date('2026-12-26T21:30:00Z'))).toBe('2026-12-27')
  })

  it('son 24 saati göreli, gerisini tarihle yazar', () => {
    expect(formatRelative('2026-12-26T11:59:40Z', now)).toBe('az önce')
    expect(formatRelative('2026-12-26T11:15:00Z', now)).toBe('45 dakika önce')
    expect(formatRelative('2026-12-26T09:00:00Z', now)).toBe('3 saat önce')
    expect(formatRelative('2026-12-20T09:00:00Z', now)).toMatch(/^20 Ara/)
    expect(formatRelative('2026-12-26T13:00:00Z', now)).toMatch(/^26 Ara/)
  })
})

describe('fiyat', () => {
  it('kendi para biriminde, Türkçe sayı biçimiyle yazar', () => {
    expect(formatMoney(1299.5, 'TRY')).toBe('₺1.299,50')
    expect(formatMoney(12.99, 'USD')).toBe('$12,99')
  })

  it('geçersiz para birimi kodunda çökmez', () => {
    expect(formatMoney(5, '??')).toBe('5,00 ??')
  })
})
