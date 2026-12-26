import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import {
  economy,
  emptyDashboard,
  gamePrice,
  match,
  newsItem,
  newsList,
  ok,
  okSource,
  sports,
} from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'
import { DEFAULT_WIDGETS, type Widget } from '@/utils/widgets'

const FEED = 'https://blog.example/feed'
const feed = {
  title: 'Deneme Blog',
  url: FEED,
  site_url: 'https://blog.example',
  language: 'tr',
  items: [{ id: 'f1', title: 'Blog yazısı', url: 'https://blog.example/1', image_url: null, published_at: null }],
}
const technology = { ...newsItem, id: 't1', category: 'technology', title: 'Teknoloji haberi' }
const wish = { ...gamePrice, id: 'cheapshark:612' }
const history = { items: [{ date: '2026-12-24', value: 6000 }, { date: '2026-12-25', value: 6300 }] }
const weather = {
  temperature: 4.4, feels_like: 1, humidity: 80, wind_kmh: 12, code: 61, is_day: true,
  days: [{ date: '2026-12-26', code: 3, min: 1, max: 6, rain_percent: 40 }],
}

/** Yalnızca verilen bölümler görünür. */
const show = (...shown: Partial<Widget>[]) =>
  localStorage.setItem(
    'gundem-anasayfa',
    JSON.stringify([
      ...shown.map((widget) => ({ visible: true, ...widget })),
      ...DEFAULT_WIDGETS.filter(({ id }) => !shown.some((widget) => widget.id === id)).map(({ id }) => ({ id, visible: false })),
    ]),
  )
const set = (settings: object) => localStorage.setItem('gundem-tercihler', JSON.stringify(settings))
const stored = () => JSON.parse(localStorage.getItem('gundem-ayarlar')!)

function open(path = '/') {
  const api = mockApi({
    '/dashboard': () => ok({ ...emptyDashboard, latest: [newsItem], sections: [{ category: 'technology', items: [technology] }] }),
    '/news': () => ok(newsList([newsItem])),
    '/news/sources': () => ok({ publishers: [] }),
    '/economy': () => ok(economy),
    '/economy/history': () => ok(history),
    '/sports': () => ok(sports),
    '/feed': () => ok(feed),
    '/events': () => ok({ items: [] }),
    '/games/search': () => ok({ games: [], prices: [wish] }),
    '/games/prices': () => ok({ items: [wish] }),
    '/weather': () => ok(weather, [{ ...okSource, name: 'Open-Meteo' }]),
    '/weather/places': () => ok({ items: [{ id: 1, name: 'Ankara', region: '', latitude: 39.9, longitude: 32.8 }] }),
  })
  renderApp(path)
  return api
}
const region = async (name: string) => within(await screen.findByRole('region', { name }))

it('takip edilen kelimeyi ekler ve haberlerini ister', async () => {
  show({ id: 'followed' })
  const api = open()
  const box = await region('Takip ettiklerim')
  await userEvent.type(box.getByLabelText('Takip edilen kelimeler: yeni kelime'), 'faiz, iPhone{Enter}')
  expect(await box.findByRole('link', { name: 'Deneme haberi' })).toBeInTheDocument()
  expect(api.last('/news')?.searchParams.get('any')).toBe('faiz,iPhone')
  expect(stored().followed).toEqual(['faiz', 'iPhone'])
})

it('gizlenen kelimeyi sunucuya bildirir, tek harfi kabul etmez', async () => {
  show({ id: 'latest' })
  const api = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Son haberler ayarları' }))
  const input = screen.getByLabelText('Gizlenen kelimeler: yeni kelime')
  await userEvent.type(input, 'a{Enter}')
  expect(screen.getByRole('alert')).toHaveTextContent('en az 2 harf')
  await userEvent.type(input, 'yrışma{Enter}')
  await waitFor(() => expect(api.last('/dashboard')?.searchParams.get('mute')).toBe('ayrışma'))
  await userEvent.click(screen.getByRole('button', { name: 'ayrışma: çıkar' }))
  await waitFor(() => expect(stored().muted).toEqual([]))
})

it('seçilen takımın maçını, sonucunu ve spor haberlerini gösterir', async () => {
  show({ id: 'team' })
  const api = open()
  const picker = await region('Takımım')
  await userEvent.selectOptions(await picker.findByRole('combobox'), 'Trabzonspor')
  const box = await region('Trabzonspor')
  expect(await box.findByText('Son sonuç')).toBeInTheDocument()
  expect(box.getByRole('link', { name: /Kocaelispor/ })).toBeInTheDocument()
  expect(box.queryByText('Sıradaki maç')).not.toBeInTheDocument()
  expect(box.queryByText(match.home.name)).not.toBeInTheDocument()
  expect(await box.findByRole('link', { name: 'Deneme haberi' })).toBeInTheDocument()
  expect(api.last('/news')?.searchParams.get('category')).toBe('sports')
})

it('şehir seçilince hava durumunu kaynağıyla gösterir', async () => {
  show({ id: 'weather' })
  open()
  const box = await region('Hava durumu')
  await userEvent.type(box.getByLabelText('Şehir'), 'ankara{Enter}')
  await userEvent.click(await box.findByRole('button', { name: 'Ankara' }))
  expect(await box.findByText('4°')).toBeInTheDocument()
  expect(box.getByText('Yağmurlu, hissedilen 1°')).toBeInTheDocument()
  expect(box.getByRole('link', { name: /Open-Meteo/ })).toBeInTheDocument()
  expect(stored().place.name).toBe('Ankara')
})

it('haberi kaydeder, kaydedilenlerde gösterir ve çıkarır', async () => {
  show({ id: 'latest' }, { id: 'saved' })
  open()
  const latest = await region('Son haberler')
  const button = await latest.findByRole('button', { name: 'Sonra oku: Deneme haberi' })
  await userEvent.click(button)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  const box = await region('Sonra oku')
  expect(box.getByRole('link', { name: 'Deneme haberi' })).toHaveAttribute('href', newsItem.url)
  expect(stored().saved[0]).toMatchObject({ url: newsItem.url, source: 'Kaynak A', kind: 'news' })
  await userEvent.click(button)
  expect(box.getByText(/Henüz bir şey kaydetmediniz/)).toBeInTheDocument()
})

it('oyunu istek listesine ekler', async () => {
  open('/oyunlar?tab=fiyat&q=deneme')
  await userEvent.click(await screen.findByRole('button', { name: 'İstek listesi: Deneme oyunu' }))
  await waitFor(() => expect(stored().wishlist).toEqual([{ id: '612', title: 'Deneme oyunu', image_url: null, target: null }]))
})

it('hedef fiyata inen oyunu işaretler', async () => {
  set({ wishlist: [{ id: '612', title: 'Deneme oyunu', image_url: null, target: null }] })
  const api = open('/kaydedilenler')
  expect(await screen.findByText('$9,99')).toBeInTheDocument()
  expect(api.last('/games/prices')?.searchParams.get('ids')).toBe('612')
  const target = screen.getByLabelText('Deneme oyunu: hedef fiyat (dolar)')
  await userEvent.type(target, '9.98{Enter}')
  expect(screen.queryByText('Hedefinize indi')).not.toBeInTheDocument()
  await userEvent.clear(target)
  await userEvent.type(target, '9.99{Enter}')
  expect(await screen.findByText('Hedefinize indi')).toBeInTheDocument()
})

it('eklenen siteyi seçilen bölüme katar, ayrı kutusunu kaldırır', async () => {
  show({ id: 'news:technology' }, { id: `feed:${FEED}`, title: 'Deneme Blog' })
  open()
  await region('Deneme Blog')
  await userEvent.click(screen.getByRole('button', { name: 'Deneme Blog ayarları' }))
  await userEvent.selectOptions(screen.getByLabelText('Nerede görünsün'), 'technology')
  expect(document.querySelector('main section[aria-label="Deneme Blog"]')).toBeNull()
  const section = document.querySelector<HTMLElement>('main section[aria-label="Teknoloji"]')!
  await waitFor(() => expect(section).toHaveTextContent('Blog yazısı'))
  expect(section).toHaveTextContent('Teknoloji haberi')
})

it('hazır düzene geçer ve seçimi saklar', async () => {
  show({ id: 'latest' })
  open()
  await region('Son haberler')
  await userEvent.click(screen.getByRole('button', { name: 'Spor' }))
  await region('Maçlar')
  expect(screen.queryByRole('region', { name: 'Son haberler' })).not.toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('gundem-duzenler')!).active).toBe('spor')
  await userEvent.click(screen.getByRole('button', { name: 'Genel' }))
  await region('Son haberler')
})

it('kur sınırı geçince her sayfada uyarır, geçmeyince susar', async () => {
  set({ alerts: [{ code: 'XAU', direction: 'above', value: 6000 }, { code: 'USD', direction: 'below', value: 50 }] })
  open('/kaydedilenler')
  const banner = within(await screen.findByRole('status', { name: 'Kur alarmları' }))
  expect(banner.getAllByRole('listitem')).toHaveLength(1)
  expect(banner.getByRole('listitem')).toHaveTextContent('Gram altın ₺6.027,75, ₺6.000,00 sınırının üstünde')
  await userEvent.click(banner.getByRole('button', { name: 'Tamam, sil' }))
  await waitFor(() => expect(stored().alerts).toHaveLength(1))
})

it('alarm yoksa kur istemez', async () => {
  const api = open('/kaydedilenler')
  await region('Sonra oku')
  expect(api.count('/economy')).toBe(0)
})

it('fiyat grafiği değişimi, seçilen günü ve tabloyu gösterir', async () => {
  open('/ekonomi')
  const chart = await region('Fiyat grafiği')
  const slider = await chart.findByRole('slider')
  expect(slider).toHaveAttribute('aria-valuetext', '25 Aralık 2026: ₺6.300,00')
  slider.focus()
  await userEvent.keyboard('{ArrowLeft}')
  expect(slider).toHaveAttribute('aria-valuetext', '24 Aralık 2026: ₺6.000,00')
  expect(chart.getByText('%5,00 arttı')).toBeInTheDocument()
  expect(chart.getByText(/anlık fiyattan farklı olabilir/)).toBeInTheDocument()
})

it('yedek dosyasını onaydan sonra yükler, yabancı dosyayı reddeder', async () => {
  show({ id: 'latest' })
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Özelleştir' }))
  const input = screen.getByLabelText('Yedek dosyası')
  await userEvent.upload(input, new File(['{}'], 'yanlis.json', { type: 'application/json' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('GÜNDEM yedeği değil')
  const backup = { app: 'gundem', version: 1, data: { 'gundem-tercihler': '{"team":"X"}' } }
  await userEvent.upload(input, new File([JSON.stringify(backup)], 'yedek.json', { type: 'application/json' }))
  expect(await screen.findByRole('button', { name: 'Yükle ve değiştir' })).toBeInTheDocument()
  // Onaydan önce hiçbir şey yazılmaz.
  expect(localStorage.getItem('gundem-ayarlar')).toBeNull()
})
