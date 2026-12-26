import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { economy, emptyDashboard, fail, failedSource, match, newsItem, newsList, ok } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

const FEED_URL = 'https://blog.example/feed'
const feed = {
  title: 'Deneme Blog',
  url: FEED_URL,
  site_url: 'https://blog.example',
  language: 'tr-TR',
  items: [{ id: 'f1', title: 'Blog yazısı', url: 'https://blog.example/1', image_url: null, published_at: null }],
}

const game = (id: string, home: string, away: string) => ({
  ...match,
  id,
  home: { name: home, badge_url: null },
  away: { name: away, badge_url: null },
})
const leagues = [
  { id: '4339', name: 'Süper Lig', sport: 'football', broadcasters: ['beIN SPORTS'], upcoming: [game('a', 'Çorum', 'Konyaspor')], results: [], table: null },
  {
    id: '4546',
    name: 'EuroLeague',
    sport: 'basketball',
    broadcasters: ['S Sport'],
    upcoming: [game('b', 'Bayern', 'Besiktas Basketbol'), game('c', 'Baskonia', 'Valencia')],
    results: [],
    table: null,
  },
]

// Yalnızca haber bölümleri görünsün; diğer uç noktalar bu testlerin konusu değil.
beforeEach(() => {
  const hidden = ['weather', 'followed', 'team', 'happenings', 'wishlist', 'saved', 'rates', 'matches', 'fixtures', 'trending', 'events', 'social', 'ai', 'giveaways', 'deals', 'top', 'table', 'f1', 'quakes', 'astrology', 'videos', 'series', 'movies']
  localStorage.setItem(
    'gundem-anasayfa',
    JSON.stringify([
      { id: 'latest', visible: true },
      { id: 'news:world', visible: true },
      ...hidden.map((id) => ({ id, visible: false })),
    ]),
  )
})

function open(feedReply: (url: URL) => Response = () => ok(feed), latest = [newsItem]) {
  const api = mockApi({
    '/dashboard': () => ok({ ...emptyDashboard, latest }),
    '/news': () => ok(newsList([newsItem])),
    '/news/sources': () =>
      ok({ publishers: [{ source: newsItem.source, language: 'tr', categories: ['turkey'] }] }),
    '/economy': () => ok(economy),
    '/sports': () => ok({ pending: false, leagues }),
    '/feed': feedReply,
  })
  renderApp('/')
  return api
}
const openPanel = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Özelleştir' }))
  return within(screen.getByRole('dialog', { name: 'Ana sayfayı özelleştir' }))
}
// Panel açıkken sayfa yardımcı teknolojilerden gizlenir; bölümler yine de DOM'dadır.
const blocks = () =>
  [...document.querySelectorAll('main section')].map((section) => section.getAttribute('aria-label'))

it('bölümü gizler, düzeni saklar ve gizli bölümün verisini istemez', async () => {
  const api = open()
  const panel = await openPanel()
  await waitFor(() => expect(blocks()).toContain('Dünya'))
  const toggle = panel.getByRole('switch', { name: 'Dünya: göster' })
  expect(toggle).toBeChecked()
  await userEvent.click(toggle)
  expect(toggle).not.toBeChecked()
  expect(blocks()).not.toContain('Dünya')
  const stored = JSON.parse(localStorage.getItem('gundem-anasayfa')!)
  expect(stored).toContainEqual({ id: 'news:world', visible: false })
  expect(api.count('/sports')).toBe(0)
})

it('oklarla sıralar ve odağı korur', async () => {
  open()
  const panel = await openPanel()
  await waitFor(() => expect(blocks().slice(0, 2)).toEqual(['Son haberler', 'Dünya']))
  const down = panel.getByRole('button', { name: 'Son haberler: aşağı taşı' })
  await userEvent.click(down)
  expect(blocks().slice(0, 2)).toEqual(['Dünya', 'Son haberler'])
  expect(down).toHaveFocus()
  expect(panel.getByText('Son haberler, 2. sırada')).toBeInTheDocument()
})

it('sürükleyerek sıralar', async () => {
  open()
  const panel = await openPanel()
  await waitFor(() => expect(blocks()).toContain('Dünya'))
  const row = (name: string) => panel.getByText(name).closest('li')!
  const dataTransfer = { setData: () => {}, effectAllowed: '' }
  fireEvent.dragStart(row('Dünya'), { dataTransfer })
  fireEvent.dragOver(row('Son haberler'), { dataTransfer })
  fireEvent.dragEnd(row('Dünya'), { dataTransfer })
  expect(blocks().slice(0, 2)).toEqual(['Dünya', 'Son haberler'])
})

const openSection = async (name: string) => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: `${name} ayarları` }))
  return within(panel.getByRole('region', { name: `${name} ayarları` }))
}
const openAddForm = async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Kaynak ekle' }))
  return panel
}
const addFeed = async (panel: Awaited<ReturnType<typeof openPanel>>, address: string) => {
  await userEvent.type(panel.getByLabelText('Site veya RSS adresi'), address)
  await userEvent.click(panel.getByRole('button', { name: 'Adresi ekle' }))
}

it('site adresiyle kaynak ekler ve kaldırır', async () => {
  const asked: (string | null)[] = []
  open((url) => {
    asked.push(url.searchParams.get('url'))
    return ok(feed)
  })
  const panel = await openAddForm()
  await addFeed(panel, 'blog.example')
  await waitFor(() => expect(blocks()[0]).toBe('Deneme Blog'))
  expect(asked[0]).toBe('blog.example')
  expect(await screen.findByText('Blog yazısı')).toBeInTheDocument()
  await userEvent.click(panel.getByRole('button', { name: 'Deneme Blog ayarları' }))
  await userEvent.click(panel.getByRole('button', { name: 'Bölümü kaldır' }))
  expect(blocks()).not.toContain('Deneme Blog')
})

it('eklenen kaynağın adını ve adresini günceller', async () => {
  const other = { ...feed, title: 'Yeni Blog', url: 'https://yeni.example/feed' }
  open((url) => ok(url.searchParams.get('url')?.includes('yeni') ? other : feed))
  const panel = await openAddForm()
  await addFeed(panel, 'blog.example')
  await userEvent.click(await panel.findByRole('button', { name: 'Deneme Blog ayarları' }))
  const edit = async (name: string, label: string, value: string) => {
    const form = within(panel.getByRole('form', { name: `${name}: düzenle` }))
    await userEvent.clear(form.getByLabelText(label))
    await userEvent.type(form.getByLabelText(label), value)
    await userEvent.click(form.getByRole('button', { name: 'Kaydet' }))
  }
  await edit('Deneme Blog', 'Ad', 'Okuduklarım')
  expect(blocks()[0]).toBe('Okuduklarım')
  await edit('Okuduklarım', 'Adres', 'yeni.example')
  await waitFor(() => expect(blocks()[0]).toBe('Yeni Blog'))
  const [first] = JSON.parse(localStorage.getItem('gundem-anasayfa')!)
  expect(first).toEqual({ id: 'feed:https://yeni.example/feed', title: 'Yeni Blog', visible: true })
})

it('kaynağı yalnızca o bölümde kapatır ve ayrı bölüm olarak ekler', async () => {
  const api = open()
  const settings = await openSection('Türkiye')
  const publisher = await settings.findByRole('switch', { name: 'Kaynak A' })
  expect(publisher).toBeChecked()
  // İngilizce oyun siteleri baştan kapalıdır.
  expect(api.last('/dashboard')?.searchParams.get('exclude')).toBe('eurogamer,pcgamer,rps')
  await userEvent.click(publisher)
  expect(publisher).not.toBeChecked()
  await waitFor(() =>
    expect(api.last('/dashboard')?.searchParams.get('exclude')).toBe('eurogamer,pcgamer,rps,turkey:kaynak-a'),
  )
  await userEvent.click(settings.getByRole('button', { name: 'Kaynak A: ayrı bölüm olarak ekle' }))
  expect(blocks()[0]).toBe('Kaynak A')
  await waitFor(() => expect(api.last('/news')?.searchParams.get('source')).toBe('kaynak-a'))
  // Kendi bölümü açıkça istendiği için kapalı olsa da gösterilir.
  expect(api.last('/news')?.searchParams.get('exclude')).toBeNull()
})

it('döviz bölümünü simge ve fiyata kadar küçültür', async () => {
  open()
  const settings = await openSection('Döviz ve altın')
  await userEvent.click(settings.getByRole('switch', { name: 'Ana sayfada göster' }))
  const block = () => document.querySelector('main section[aria-label^="Altın"], main section[aria-label^="Döviz"]')!
  await waitFor(() => expect(block()).toHaveTextContent('₺6.027,75'))
  await userEvent.click(settings.getByRole('switch', { name: 'ABD doları' }))
  expect(block()).toHaveAccessibleName('Döviz ve altın')
  expect(block()).toHaveTextContent('₺51,55')
  expect(block()).toHaveTextContent('TCMB satış')

  for (const name of ['Başlık', 'Kur adları', 'Kaynak satırı']) {
    await userEvent.click(settings.getByRole('switch', { name }))
  }
  expect(block().querySelector('h2')).not.toBeInTheDocument()
  expect(block()).not.toHaveTextContent('TCMB')
  expect(block()).toHaveTextContent('₺51,55')

  await userEvent.click(settings.getByRole('switch', { name: 'ABD doları' }))
  await userEvent.click(settings.getByRole('switch', { name: 'Gram altın' }))
  expect(block()).toHaveTextContent('Hiçbir kur seçili değil')
  expect(JSON.parse(localStorage.getItem('gundem-ayarlar')!).rates).toEqual([])
})

it('maçları Türk ve yabancı takımlara göre süzer', async () => {
  open()
  const settings = await openSection('Maçlar')
  await userEvent.click(settings.getByRole('switch', { name: 'Ana sayfada göster' }))
  const block = () => document.querySelector('main section[aria-label="Maçlar"]')!
  await waitFor(() => expect(block().querySelectorAll('li')).toHaveLength(3))
  await userEvent.click(settings.getByRole('radio', { name: 'Türk' }))
  expect(block().querySelectorAll('li')).toHaveLength(2)
  expect(block()).not.toHaveTextContent('Baskonia')
  await userEvent.click(settings.getByRole('radio', { name: 'Yabancı' }))
  expect(block().querySelectorAll('li')).toHaveLength(1)
  expect(block()).toHaveTextContent('Baskonia')
})

it('maçları branşa göre ayırır, lig ve kanal gizlenebilir', async () => {
  open()
  const settings = await openSection('Maçlar')
  await userEvent.click(settings.getByRole('switch', { name: 'Ana sayfada göster' }))
  const block = () => document.querySelector('main section[aria-label="Maçlar"]')!
  const sport = (name: string) => block().querySelector(`section[aria-label="${name}"]`)
  await waitFor(() => expect(sport('Futbol')).toHaveTextContent('Çorum'))
  expect(sport('Futbol')).toHaveTextContent('beIN SPORTS')
  expect(sport('Basketbol')).toHaveTextContent('S Sport')
  // Maçı olmayan branşın başlığı boş durmaz.
  expect(sport('Voleybol')).toBeNull()
  expect(block()).toHaveTextContent('ligin Türkiye’deki yayıncısıdır')

  await userEvent.click(settings.getByRole('switch', { name: 'Kanal bilgisi' }))
  expect(block()).not.toHaveTextContent('beIN SPORTS')
  expect(block()).not.toHaveTextContent('yayıncısıdır')
  await userEvent.click(settings.getByRole('switch', { name: 'Futbol' }))
  expect(sport('Futbol')).toBeNull()
  expect(sport('Basketbol')).toBeInTheDocument()
  const stored = JSON.parse(localStorage.getItem('gundem-anasayfa')!)
  expect(stored.find(({ id }: { id: string }) => id === 'matches').style).toEqual({ channels: false, hiddenLeagues: ['4339'] })
})

it('fikstürü gün gün gösterir ve maç sayısını sınırlar', async () => {
  open()
  const settings = await openSection('Fikstür')
  await userEvent.click(settings.getByRole('switch', { name: 'Ana sayfada göster' }))
  const block = () => document.querySelector('main section[aria-label="Fikstür"]')!
  await waitFor(() => expect(block().querySelectorAll('li')).toHaveLength(3))
  expect(block().querySelector('h3')).toHaveTextContent('15 Ocak 2099 Perşembe')
  expect(block().querySelector('time')).toHaveTextContent(/^20:00$/)
  fireEvent.change(settings.getByRole('slider', { name: /Maç sayısı/ }), { target: { value: '1' } })
  expect(block().querySelectorAll('li')).toHaveLength(1)
})

it('akışı olmayan siteyi eklemez, nedenini söyler', async () => {
  const message = 'Bu adreste RSS akışı bulunamadı'
  open(() => fail(502, 'upstream_unavailable', 'Ulaşılamıyor', [{ ...failedSource, message }]))
  const panel = await openAddForm()
  await addFeed(panel, 'bos.example')
  expect(await panel.findByText(`Eklenemedi: ${message}`)).toBeInTheDocument()
  expect(blocks()[0]).toBe('Son haberler')
})

it('listeden seçilen bölümün görünümünü değiştirir', async () => {
  const image = { ...newsItem, image_url: 'https://a.example/1.jpg' }
  open(undefined, [image, { ...image, id: 'n2', title: 'İkinci haber' }])
  const panel = await openPanel()
  const block = () => document.querySelector('main section[aria-label="Son haberler"]')!
  await waitFor(() => expect(block().querySelectorAll('img')).toHaveLength(2))

  await userEvent.click(panel.getByRole('button', { name: 'Son haberler ayarları' }))
  const settings = within(panel.getByRole('region', { name: 'Son haberler ayarları' }))
  expect(settings.getByRole('radio', { name: 'Liste' })).toBeChecked()
  await userEvent.click(settings.getByRole('radio', { name: 'Slider' }))
  expect(block().querySelector('.snap-row')).toBeInTheDocument()
  await userEvent.click(settings.getByRole('switch', { name: 'Resimler' }))
  expect(block().querySelectorAll('img')).toHaveLength(0)
  expect(settings.queryByRole('group', { name: 'Resim şekli' })).not.toBeInTheDocument()
  fireEvent.change(settings.getByRole('slider', { name: /Öğe sayısı/ }), { target: { value: '1' } })
  expect(block().querySelectorAll('li')).toHaveLength(1)
  await userEvent.click(settings.getByRole('radio', { name: 'Geniş' }))
  const [stored] = JSON.parse(localStorage.getItem('gundem-anasayfa')!)
  expect(stored.style).toEqual({ view: 'slider', images: false, count: 1, width: 3 })

  await userEvent.click(settings.getByRole('button', { name: 'Varsayılan görünüm' }))
  expect(block().querySelectorAll('img')).toHaveLength(2)
  await userEvent.click(settings.getByRole('button', { name: 'Tüm bölümler' }))
  expect(panel.getByRole('button', { name: 'Son haberler ayarları' })).toHaveFocus()
})

it('ana sayfadaki düğme bölümün kendi ayarlarını açar', async () => {
  open()
  const main = within(screen.getByRole('main'))
  await userEvent.click(await main.findByRole('button', { name: 'Dünya ayarları' }))
  const panel = within(screen.getByRole('dialog', { name: 'Ana sayfayı özelleştir' }))
  expect(panel.getByRole('region', { name: 'Dünya ayarları' })).toBeInTheDocument()
  // Panel açıkken başka bir bölüme geçilebilir.
  await userEvent.click(main.getByRole('button', { name: 'Son haberler ayarları' }))
  expect(panel.getByRole('region', { name: 'Son haberler ayarları' })).toBeInTheDocument()
})
