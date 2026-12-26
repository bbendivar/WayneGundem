import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { failedSource, newsItem, ok, okSource } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

const source = { id: 'google_trends', name: 'Google Trends', url: 'https://t.example' }
const trend = {
  id: 't1',
  title: 'uludağ',
  description: null,
  url: 'https://t.example/uludag',
  image_url: null,
  volume_text: '200+ arama',
  started_at: null,
  language: 'tr',
  articles: [{ title: 'Uludağ haberi', url: 'https://a.example/1', publisher: 'A' }],
  source,
}
const platform = (id: string, configured: boolean, items: unknown[] = []) => ({
  id,
  name: id,
  region: 'Türkiye',
  configured,
  items,
})

it('sosyal sayfası trendleri gösterir, X ve Threads için nedenini söyler', async () => {
  mockApi({
    '/social': () =>
      ok(
        {
          platforms: [
            platform('google_trends', true, [trend]),
            platform('x', false),
            platform('bluesky', true),
          ],
        },
        [{ ...okSource, ...source }, { ...failedSource, id: 'bluesky', name: 'Bluesky' }],
      ),
  })
  renderApp('/sosyal')
  expect(await screen.findByRole('link', { name: 'uludağ' })).toHaveAttribute('href', trend.url)
  expect(screen.getByText('200+ arama')).toBeInTheDocument()
  expect(screen.getByText(/X_BEARER_TOKEN/)).toBeInTheDocument()
  expect(screen.getByText(/Threads otomatik veri toplamayı yasaklıyor/)).toBeInTheDocument()
  expect(screen.getByText(/Ulaşılamayan kaynaklar/)).toHaveTextContent('Bluesky')
  // Ulaşılamayan kaynak için "trend yok" denmez.
  expect(screen.getByText('Veriler şu anda alınamıyor.')).toBeInTheDocument()
  expect(screen.queryByText('Şu anda trend yok.')).not.toBeInTheDocument()
})

it('yapay zekâ sayfası sıralama türünü değiştirir', async () => {
  const entry = {
    rank: 1,
    model: 'Model A',
    organization: 'kurum',
    open_license: false,
    rating: 1500,
    margin: 10,
    votes: 5000,
  }
  const board = { published: '2026-12-24' }
  mockApi({
    '/ai': () =>
      ok({
        leaderboards: [
          { ...board, id: 'text', label: 'Sohbet', entries: [entry] },
          { ...board, id: 'webdev', label: 'Kodlama', entries: [{ ...entry, model: 'Model B' }] },
        ],
        new_models: [],
        open_models: [],
        news: [newsItem],
      }),
  })
  renderApp('/yapay-zeka')
  const table = await screen.findByRole('table')
  expect(within(table).getByRole('rowheader', { name: /Model A/ })).toBeInTheDocument()
  expect(within(table).getByText('±10')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Kodlama' }))
  expect(await screen.findByRole('rowheader', { name: /Model B/ })).toBeInTheDocument()
  expect(screen.getByText('Yeni model bilgisi yok.')).toBeInTheDocument()
})
