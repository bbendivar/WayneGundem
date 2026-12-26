import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { emptyDashboard, emptySearch, failedSource, newsItem, ok, okSource } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

describe('arama', () => {
  it('üst çubuktan arama sayfasına gider', async () => {
    const api = mockApi({
      '/dashboard': () => ok(emptyDashboard),
      '/search': () => ok({ ...emptySearch, news: [newsItem] }),
    })
    const router = renderApp('/')
    await userEvent.type(screen.getByRole('searchbox'), 'yapay zekâ{Enter}')
    expect(await screen.findByText('Deneme haberi')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/arama')
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('yapay zekâ')
    expect(api.last('/search')?.searchParams.get('q')).toBe('yapay zekâ')
  })

  it('filtreleri URL’den okur, değişiklikleri URL’ye yazar', async () => {
    const api = mockApi({ '/search': () => ok(emptySearch) })
    const router = renderApp('/arama?q=zelda&type=news,games&category=gaming&to=2026-12-31')
    await screen.findByText(/için sonuç bulunamadı/)
    expect(Object.fromEntries(api.last('/search')!.searchParams)).toEqual({
      q: 'zelda',
      exclude: 'eurogamer,pcgamer,rps',
      type: 'news,games',
      category: 'gaming',
      to: '2026-12-31',
    })
    expect(screen.getByRole('searchbox')).toHaveValue('zelda')
    expect(screen.getByRole('button', { name: 'Haberler' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Haberler' }))
    await waitFor(() => expect(api.last('/search')?.searchParams.get('type')).toBe('games'))
    await userEvent.click(screen.getByRole('button', { name: 'Filtreleri temizle' }))
    await waitFor(() => expect(router.state.location.search).toBe('?q=zelda'))
  })

  it('kısa sorguda istek atmaz', () => {
    const api = mockApi({})
    renderApp('/arama?q=a')
    expect(screen.getByText(/2–100 karakter yazın/)).toBeInTheDocument()
    expect(api.count('/search')).toBe(0)
  })

  it('kısmi hatada boş sonucun eksik olabileceğini söyler', async () => {
    mockApi({ '/search': () => ok(emptySearch, [okSource, failedSource]) })
    renderApp('/arama?q=zelda')
    expect(await screen.findByText(/liste eksik olabilir/)).toBeInTheDocument()
    expect(screen.getByText(/Ulaşılamayan kaynaklar/)).toHaveTextContent('Kaynak B')
  })
})
