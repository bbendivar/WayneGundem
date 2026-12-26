import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { economy, emptyDashboard, fail, giveaway, newsItem, newsList, ok, sports } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

const related = [{ title: 'Aynı olay', url: 'https://b.example/1', source: { id: 'b', name: 'Kaynak B', url: 'https://b.example' } }]
const summary = { configured: false, model: 'claude-opus-5-6', daily_limit: 5, remaining_today: 5, summary: null }
const race = {
  round: 1, name: 'Avustralya Grand Prix', circuit: 'Albert Park', city: 'Melbourne', country: 'Avustralya', url: null,
  date: '2099-03-07', starts_at: '2099-03-07T04:00:00Z', qualifying_at: null, sprint_at: null,
}
const formula1 = {
  season: 2099, races: [race], next_season: null, last_race: null, teams: [],
  drivers: [{ position: 1, driver: 'Kimi Antonelli', team: 'Mercedes', points: 442, wins: 9 }],
}
const quake = (id: string, magnitude: number, place: string) => ({
  id, magnitude, place, depth_km: 7, latitude: 39.1, longitude: 28.2, occurred_at: '2026-12-26T08:00:00Z',
})

it('birleşen haberin öteki kaynakları düğmeyle açılır', async () => {
  mockApi({ '/news': () => ok(newsList([{ ...newsItem, related }])) })
  renderApp('/haberler')
  const button = await screen.findByRole('button', { name: '2 kaynak' })
  expect(screen.queryByText(/Aynı olay/)).toBeNull()
  await userEvent.click(button)
  expect(screen.getByRole('link', { name: /Kaynak B: Aynı olay/ })).toHaveAttribute('href', 'https://b.example/1')
})

it('gruplama kapatılınca haberler birleştirilmeden istenir', async () => {
  localStorage.setItem('gundem-tercihler', JSON.stringify({ groupNews: false }))
  const api = mockApi({ '/news': () => ok(newsList([newsItem])) })
  renderApp('/haberler')
  await screen.findByText('Deneme haberi')
  expect(api.last('/news')?.searchParams.has('group')).toBe(false)
})

it('günün özeti haberleri, kurları, maçları ve oyunları toplar', async () => {
  const top = { ...newsItem, id: 't1', title: 'Çok yazılan haber', related }
  mockApi({
    '/dashboard': () => ok({ ...emptyDashboard, top_stories: [top], latest: [newsItem, top], giveaways: [giveaway] }),
    '/summary': () => ok(summary),
    '/economy': () => ok(economy),
    '/sports': () => ok(sports),
  })
  renderApp('/ozet')
  const news = within(await screen.findByRole('region', { name: 'Öne çıkan haberler' }))
  // Öne çıkan önce gelir ve son haberlerde yinelenmez.
  await waitFor(() =>
    expect(news.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Çok yazılan haber',
      'Deneme haberi',
    ]),
  )
  expect(await screen.findByText('Takip ettiğiniz liglerde bugün maç yok.')).toBeInTheDocument()
  expect(await screen.findByText('Deneme oyunu')).toBeInTheDocument()
  expect(await screen.findByText(/kendi Claude anahtarınız gerekir/)).toBeInTheDocument()
})

it('yapay zekâ özeti yalnızca istenince yazılır, hata açıkça söylenir', async () => {
  const written = { lines: ['Birinci madde.'], created_at: '2026-12-26T09:00:00Z', news_count: 40 }
  let isWritten = false
  const api = mockApi({
    '/dashboard': () => ok(emptyDashboard),
    '/economy': () => ok(economy),
    '/sports': () => ok(sports),
    '/summary': () => {
      if (!isWritten) {
        isWritten = true
        return ok({ ...summary, configured: true })
      }
      return api.count('/summary') === 2
        ? fail(409, 'unavailable', 'Bugünkü özet hakkı doldu.')
        : ok({ ...summary, configured: true, remaining_today: 4, summary: written })
    },
  })
  renderApp('/ozet')
  const button = await screen.findByRole('button', { name: 'Özetle' })
  expect(api.count('/summary')).toBe(1)
  await userEvent.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Bugünkü özet hakkı doldu.')
  await userEvent.click(button)
  expect(await screen.findByText('Birinci madde.')).toBeInTheDocument()
  expect(screen.getByText(/Bugün kalan: 4\/5/)).toBeInTheDocument()
})

it('spor sayfası puan durumunu gösterir, eksik tabloyu tam gibi sunmaz', async () => {
  const row = {
    rank: 1, team: { name: 'Galatasaray', badge_url: null }, played: 16, won: 12, drawn: 3, lost: 1,
    goals_for: 40, goals_against: 12, points: 39,
  }
  const [first, ...rest] = sports.leagues
  mockApi({
    '/news': () => ok(newsList([])),
    '/sports': () => ok({ ...sports, leagues: [{ ...first, table: { is_complete: false, rows: [row] } }, ...rest] }),
  })
  renderApp('/spor')
  const table = await screen.findByRole('table', { name: 'Süper Lig puan durumu' })
  expect(within(table).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['1', '16', '12', '3', '1', '+28', '39'])
  expect(screen.getByText(/yalnızca ilk beş sıra var/)).toBeInTheDocument()
})

it('Formula 1 sıradaki yarışı ve sıralamayı gösterir', async () => {
  mockApi({ '/sports/f1': () => ok(formula1) })
  renderApp('/formula-1')
  const next = within(await screen.findByRole('region', { name: 'Sıradaki yarış' }))
  expect(next.getByText('Avustralya Grand Prix')).toBeInTheDocument()
  expect(next.getByRole('button', { name: /takvim/i })).toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'Pilotlar sıralaması' })).toHaveTextContent('Kimi Antonelli Mercedes442')
})

it('sezon bittiyse ve yeni takvim yoksa bunu söyler', async () => {
  const past = { ...race, date: '2026-03-08', starts_at: null }
  mockApi({ '/sports/f1': () => ok({ ...formula1, season: 2026, races: [past], next_season: { season: 2027, races: [] } }) })
  renderApp('/formula-1')
  expect(await screen.findByText(/2027 yarış takvimi kaynakta henüz/)).toBeInTheDocument()
})

it('depremleri büyüklüğe göre süzer', async () => {
  mockApi({ '/earthquakes': () => ok({ items: [quake('1', 4.7, 'Sındırgı'), quake('2', 2.1, 'Göksun')] }) })
  renderApp('/depremler')
  expect(await screen.findByText('Göksun')).toBeInTheDocument()
  const slider = screen.getByRole('slider')
  fireEvent.change(slider, { target: { value: '4' } })
  expect(screen.queryByText('Göksun')).toBeNull()
  expect(screen.getByText('Sındırgı')).toBeInTheDocument()
})

it('depremler gün gün zaman çizgisinde durur, uzak yer ayrı yazılır', async () => {
  const items = [
    quake('1', 2.4, 'Muradiye (Van)'),
    { ...quake('2', 2.3, 'Ege Denizi - [58.05 km] Datça (Muğla)'), occurred_at: '2026-12-25T08:00:00Z' },
  ]
  mockApi({ '/earthquakes': () => ok({ items }) })
  renderApp('/depremler')
  expect(await screen.findByRole('link', { name: 'Ege Denizi' })).toBeInTheDocument()
  expect(screen.getByText(/en yakın yer Datça \(Muğla\), 58 km/)).toBeInTheDocument()
  expect(screen.getAllByText('1 deprem')).toHaveLength(2)
})

it('astrolojide burç seçilir, dönem değişir ve seçim hatırlanır', async () => {
  mockApi({})
  renderApp('/astroloji')
  expect(await screen.findByText(/burcunuzu seçin/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('radio', { name: /Aslan/ }))
  expect(screen.getByRole('region', { name: 'Bugün öne çıkan' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Haftalık' }))
  const week = within(await screen.findByRole('region', { name: 'Gün gün hafta' }))
  expect(week.getByText(/^Bugün/)).toBeInTheDocument()
  expect(week.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3)
  expect(screen.getByRole('link', { name: 'Milliyet' })).toHaveAttribute(
    'href',
    'https://www.milliyet.com.tr/pembenar/astroloji/aslan-burcu-haftalik-yorum/',
  )
  await userEvent.click(screen.getByRole('link', { name: 'Yıllık' }))
  expect(await screen.findByRole('region', { name: 'Yılın önemli tarihleri' })).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('gundem-ayarlar') ?? '{}').sign).toBe('aslan')
})

it('film sayfası anahtar yokken sinema listesi uydurmaz', async () => {
  const movie = { id: 'm', title: 'Deneme filmi', url: 'https://tv.example/1', image_url: null, release_date: '2026-10-01', note: null, youtube_url: null }
  mockApi({ '/screen': () => ok({ episodes: [], digital: [movie], cinema: null }) })
  renderApp('/film-dizi')
  expect(await screen.findByText('Deneme filmi')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Vizyondaki filmler' })).toHaveTextContent('kaynak bulunamadı')
})

it('YouTube bağlantısı yalnızca resmî kanalı bilinen dizide görünür', async () => {
  const episode = (id: string, show: string, youtube_url: string | null) => ({
    id, show, title: null, season: 1, number: 1, airs_at: new Date(Date.now() + 3_600_000).toISOString(),
    channel: 'Kanal D', url: 'https://tv.example/2', image_url: null, youtube_url,
  })
  const url = 'https://www.youtube.com/channel/UCBmIU28lqzGn_7ehXaJuzhA'
  mockApi({ '/screen': () => ok({ episodes: [episode('1', 'Uzak Şehir', url), episode('2', 'Hamal', null)], digital: [], cinema: null }) })
  renderApp('/film-dizi')
  expect(await screen.findByRole('link', { name: 'Uzak Şehir: YouTube kanalı' })).toHaveAttribute('href', url)
  expect(screen.queryByRole('link', { name: 'Hamal: YouTube kanalı' })).toBeNull()
})

it('YouTube kanalı eklenir, videoları görünür ve çıkarılır', async () => {
  const url = 'https://www.youtube.com/feeds/videos.xml?channel_id=UC1'
  const api = mockApi({
    '/feed': () => ok({
      title: 'TRT Haber', url, site_url: 'https://www.youtube.com', language: null,
      items: [{ id: 'v1', title: 'Yeni video', url: 'https://www.youtube.com/watch?v=1', image_url: null, published_at: '2026-12-26T08:00:00Z' }],
    }),
  })
  renderApp('/videolar')
  const input = await screen.findByRole('textbox', { name: 'YouTube kanalı' })
  await userEvent.type(input, 'trt haber')
  await userEvent.click(screen.getByRole('button', { name: 'Kanal ekle' }))
  expect(await screen.findByText(/Kanalın @adını/)).toBeInTheDocument()
  expect(api.count('/feed')).toBe(0)
  await userEvent.clear(input)
  await userEvent.type(input, '@trthaber')
  await userEvent.click(screen.getByRole('button', { name: 'Kanal ekle' }))
  expect(await screen.findByText('Yeni video')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'TRT Haber: kanalı çıkar' }))
  expect(screen.queryByText('Yeni video')).toBeNull()
})

it('ayarlar: bildirim izin verilince açılır ve denenebilir', async () => {
  const sent: string[] = []
  class FakeNotification {
    static permission = 'default'
    static requestPermission = () => Promise.resolve((FakeNotification.permission = 'granted'))
    constructor(title: string) {
      sent.push(title)
    }
  }
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('Notification', FakeNotification)
  mockApi({ '/network': () => ok({ phone_url: 'http://192.168.1.5:5173' }), '/summary': () => ok(summary), '/news/sources': () => ok({ publishers: [] }), '/games/free': () => ok({ items: [giveaway] }) })
  renderApp('/ayarlar')
  await userEvent.click(await screen.findByRole('switch', { name: /^Bildirimler/ }))
  await userEvent.click(await screen.findByRole('button', { name: 'Deneme bildirimi gönder' }))
  // Zaten açık olan kampanya ilk açılışta "yeni" diye bildirilmez.
  expect(sent).toEqual(['GÜNDEM'])
  expect(await screen.findByText('http://192.168.1.5:5173')).toBeInTheDocument()
})

it('ayarlar: telefonda bildirimin neden açılamadığını söyler', async () => {
  vi.stubGlobal('isSecureContext', false)
  mockApi({ '/network': () => ok({ phone_url: null }), '/summary': () => ok(summary), '/news/sources': () => ok({ publishers: [] }) })
  renderApp('/ayarlar')
  expect(await screen.findByText(/telefonda açılamaz/)).toBeInTheDocument()
  expect(await screen.findByText(/yalnızca bu bilgisayardan açılıyor/)).toBeInTheDocument()
})

it('ayarlar: menüdeki sayfa, haber kategorisi ve kaynağı kapatılır', async () => {
  const publisher = (id: string, name: string) => ({
    source: { id, name, url: 'https://a.example' }, language: 'tr', categories: ['sports', 'world'],
  })
  const api = mockApi({
    '/network': () => ok({ phone_url: null }),
    '/summary': () => ok(summary),
    '/news/sources': () => ok({ publishers: [publisher('aa', 'Anadolu Ajansı'), publisher('trt', 'TRT Haber')] }),
    '/news': () => ok(newsList([newsItem])),
  })
  const router = renderApp('/ayarlar')
  const menu = within(screen.getAllByRole('navigation', { name: 'Ana menü' })[0])
  await userEvent.click(await screen.findByRole('switch', { name: 'Menüde Depremler' }))
  expect(menu.queryByRole('link', { name: 'Depremler' })).toBeNull()
  expect(menu.getByRole('link', { name: 'Ana sayfa' })).toBeInTheDocument()

  await userEvent.click(await screen.findByRole('button', { name: 'Dünya kaynakları' }))
  await userEvent.click(screen.getByRole('switch', { name: 'TRT Haber' }))
  expect(screen.getByRole('button', { name: 'Dünya kaynakları' })).toHaveTextContent('1/2 kaynak açık')
  await userEvent.click(screen.getByRole('switch', { name: 'Spor haberleri' }))

  await act(() => router.navigate('/haberler'))
  await screen.findByText('Deneme haberi')
  const excluded = () => api.last('/news')?.searchParams.get('exclude')?.split(',')
  expect(excluded()).toEqual(expect.arrayContaining(['world:trt', 'sports:*']))
  expect(screen.queryByRole('link', { name: 'Sağlık' })).toBeInTheDocument()
  const tabs = within(screen.getByRole('navigation', { name: 'Haber kategorileri' }))
  expect(tabs.queryByRole('link', { name: 'Spor' })).toBeNull()

  // Kapalı kategorinin kendi sayfası istenirse haberleri gelir.
  await act(() => router.navigate('/haberler?category=sports'))
  await waitFor(() => expect(api.last('/news')?.searchParams.get('category')).toBe('sports'))
  expect(excluded()).not.toContain('sports:*')
})

it('önceki sürümün kaydını okur, o kayda hiç yazmaz', async () => {
  const old = JSON.stringify({ team: 'Galatasaray' })
  localStorage.setItem('gundem-tercihler', old)
  mockApi({
    '/network': () => ok({ phone_url: null }),
    '/summary': () => ok(summary),
    '/news/sources': () => ok({ publishers: [] }),
  })
  renderApp('/ayarlar')
  await userEvent.click(await screen.findByRole('switch', { name: 'Menüde Spor' }))
  expect(JSON.parse(localStorage.getItem('gundem-ayarlar')!)).toMatchObject({ team: 'Galatasaray', hiddenPages: ['/spor'] })
  expect(localStorage.getItem('gundem-tercihler')).toBe(old)
})

it('başka sekmede kaydedilen ayarı uygular ama geri yazmaz', async () => {
  mockApi({
    '/network': () => ok({ phone_url: null }),
    '/summary': () => ok(summary),
    '/news/sources': () => ok({ publishers: [] }),
  })
  renderApp('/ayarlar')
  // Daha yeni bir sürümün, bu sekmenin tanımadığı alanı.
  const newValue = JSON.stringify({ hiddenPages: ['/spor'], yeniAlan: 1 })
  localStorage.setItem('gundem-ayarlar', newValue)
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'gundem-ayarlar', newValue })))
  expect(screen.getByRole('switch', { name: 'Menüde Spor' })).not.toBeChecked()
  expect(localStorage.getItem('gundem-ayarlar')).toBe(newValue)
})
