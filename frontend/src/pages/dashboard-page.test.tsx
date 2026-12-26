import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import {
  economy,
  emptyDashboard,
  fail,
  failedSource,
  newsItem,
  newsList,
  ok,
  sports,
} from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

it('ana sayfa son haberleri, kategorileri, kurları ve maçları gösterir', async () => {
  const world = { ...newsItem, id: 'n2', category: 'world', title: 'Dünya haberi' }
  mockApi({
    '/dashboard': () =>
      ok({
        ...emptyDashboard,
        latest: [newsItem],
        sections: [
          { category: 'world', items: [world] },
          { category: 'health', items: [] },
        ],
      }),
    '/economy': () => ok(economy),
    '/sports': () => ok(sports),
    '/events': () => ok({ items: [] }),
  })
  renderApp('/')
  const block = (name: string) => within(screen.getByRole('region', { name }))
  expect(await screen.findByRole('link', { name: 'Deneme haberi' })).toBeInTheDocument()
  expect(block('Son haberler').getByText('Türkiye')).toBeInTheDocument()
  expect(block('Dünya').getByRole('link', { name: 'Dünya haberi' })).toBeInTheDocument()
  expect(block('Sağlık').getByText('Şu anda haber yok.')).toBeInTheDocument()

  // Varsayılan olarak yalnızca altın görünür.
  expect(await block('Altın').findByText('₺6.027,75')).toBeInTheDocument()
  expect(screen.queryByText('₺51,55')).not.toBeInTheDocument()
  expect(await block('Maçlar').findByText('Galatasaray')).toBeInTheDocument()
  // Açık tema varsayılandır.
  expect(document.documentElement).not.toHaveClass('dark')
})

it('kur kaynağı düşse de haberler görünür', async () => {
  mockApi({
    '/dashboard': () => ok({ ...emptyDashboard, latest: [newsItem] }),
    '/economy': () => fail(502, 'upstream_unavailable', 'Ulaşılamadı.', [failedSource]),
    '/sports': () => ok(sports),
  })
  renderApp('/')
  expect(await screen.findByRole('link', { name: 'Deneme haberi' })).toBeInTheDocument()
  const block = within(screen.getByRole('region', { name: 'Altın' }))
  expect(await block.findByRole('button', { name: 'Yeniden dene' })).toBeInTheDocument()
})

it('spor sayfası fikstürü ve skoru gösterir', async () => {
  mockApi({ '/sports': () => ok(sports), '/news': () => ok(newsList([newsItem])) })
  renderApp('/spor')
  const results = within(await screen.findByRole('region', { name: 'Son sonuçlar' }))
  expect(results.getByRole('link')).toHaveTextContent('Trabzonspor0Kocaelispor1')
  expect(results.getByText('Bitti')).toBeInTheDocument()
  const upcoming = within(screen.getByRole('region', { name: 'Fikstür' }))
  expect(upcoming.getByText('beIN SPORTS')).toBeInTheDocument()
  expect(upcoming.getByRole('link', { name: /Gaziantep/ })).toHaveTextContent('GaziantepGalatasaray')
})

it('spor sayfası branşa ve lige göre süzer', async () => {
  const [football] = sports.leagues
  const volley = {
    ...football,
    id: '4543',
    name: 'Efeler Ligi',
    sport: 'volleyball',
    upcoming: [{ ...football.upcoming[0], id: 'v1', home: { name: 'Halkbank', badge_url: null } }],
    results: [],
  }
  mockApi({
    '/sports': () => ok({ pending: false, leagues: [...sports.leagues, volley] }),
    '/news': () => ok(newsList([newsItem])),
  })
  renderApp('/spor')
  const fixtures = within(await screen.findByRole('region', { name: 'Fikstür' }))
  expect(fixtures.getAllByRole('listitem')).toHaveLength(2)
  await userEvent.click(screen.getByRole('link', { name: 'Voleybol' }))
  expect(fixtures.getByRole('listitem')).toHaveTextContent('Halkbank')
  await userEvent.click(screen.getByRole('link', { name: 'Futbol' }))
  await userEvent.click(screen.getByRole('link', { name: 'Premier League' }))
  expect(screen.getByText('Açıklanmış maç yok.')).toBeInTheDocument()
})
