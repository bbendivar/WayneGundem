import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { economy, fail, failedSource, newsItem, newsList, ok, okSource, staleSource } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

describe('haber listesi durumları', () => {
  it('önce iskelet, sonra haberleri ve kaynak bilgisini gösterir', async () => {
    let resolve = (_response: Response) => {}
    mockApi({ '/news': () => new Promise<Response>((done) => (resolve = done)) })
    renderApp('/haberler')
    expect(screen.getByRole('status', { name: 'Yükleniyor' })).toBeInTheDocument()

    await waitFor(() => {
      resolve(ok(newsList([{ ...newsItem, language: 'en' }])))
      expect(screen.getByRole('link', { name: 'Deneme haberi' })).toBeInTheDocument()
    })
    const link = screen.getByRole('link', { name: 'Deneme haberi' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByText('EN')).toBeInTheDocument()
    expect(screen.getByText(/güncellendi/)).toHaveTextContent('Kaynak A')
    expect(screen.queryByRole('status', { name: 'Yükleniyor' })).not.toBeInTheDocument()
  })

  it('boş sonucu açıkça söyler', async () => {
    mockApi({ '/news': () => ok(newsList([])) })
    renderApp('/haberler')
    expect(await screen.findByText('Şu anda haber yok.')).toBeInTheDocument()
  })

  it('hatayı ve düşen kaynağı gösterir, yeniden dener', async () => {
    let isDown = true
    mockApi({
      '/news': () =>
        isDown
          ? fail(502, 'upstream_unavailable', 'Hiçbir kaynağa ulaşılamadı.', [failedSource])
          : ok(newsList([newsItem])),
    })
    renderApp('/haberler')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Hiçbir kaynağa ulaşılamadı.')
    expect(alert).toHaveTextContent('Kaynak B (zaman aşımı)')

    isDown = false
    await userEvent.click(within(alert).getByRole('button', { name: 'Yeniden dene' }))
    expect(await screen.findByText('Deneme haberi')).toBeInTheDocument()
  })

  it('kısmi hatada haberleri düşen ve eski kaynaklarla birlikte gösterir', async () => {
    mockApi({ '/news': () => ok(newsList([newsItem]), [okSource, failedSource, staleSource]) })
    renderApp('/haberler')
    expect(await screen.findByText('Deneme haberi')).toBeInTheDocument()
    expect(screen.getByText(/Ulaşılamayan kaynaklar/)).toHaveTextContent('Kaynak B')
    expect(screen.getByText(/eski veri gösteriliyor/)).toHaveTextContent('Kaynak C')
  })
})

describe('haber filtreleri', () => {
  it('URL, sekme, kaynak ve tarihi sorguya çevirir', async () => {
    const api = mockApi({ '/news': () => ok(newsList([newsItem])) })
    const router = renderApp('/haberler?category=world&from=2026-12-01')
    await screen.findByText('Deneme haberi')
    expect(api.last('/news')?.search).toBe(
      '?category=world&from=2026-12-01&group=true&exclude=eurogamer%2Cpcgamer%2Crps&limit=30&offset=0',
    )

    await userEvent.selectOptions(screen.getByLabelText('Kaynak'), 'Kaynak A')
    await waitFor(() =>
      expect(api.last('/news')?.searchParams.get('source')).toBe('kaynak-a'),
    )
    expect(router.state.location.search).toContain('source=kaynak-a')

    await userEvent.click(screen.getByRole('link', { name: 'Bilim' }))
    await waitFor(() =>
      expect(api.last('/news')?.search).toBe('?category=science&group=true&exclude=eurogamer%2Cpcgamer%2Crps&limit=30&offset=0'),
    )
  })

  it('geçersiz URL değerlerini yok sayar', async () => {
    const api = mockApi({ '/news': () => ok(newsList([newsItem])) })
    renderApp('/haberler?category=yok&from=dun')
    await screen.findByText('Deneme haberi')
    expect(api.last('/news')?.search).toBe('?group=true&exclude=eurogamer%2Cpcgamer%2Crps&limit=30&offset=0')
  })

  it('daha fazla yükler', async () => {
    const second = { ...newsItem, id: 'n2', title: 'İkinci haber' }
    mockApi({
      '/news': (url) =>
        ok(newsList([url.searchParams.get('offset') === '0' ? newsItem : second], 2)),
    })
    renderApp('/haberler')
    await userEvent.click(await screen.findByRole('button', { name: 'Daha fazla yükle' }))
    expect(await screen.findByText('İkinci haber')).toBeInTheDocument()
    expect(screen.getByText('Deneme haberi')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Daha fazla yükle' })).not.toBeInTheDocument()
  })

  it('ekonomi ve teknoloji sayfaları doğru uç noktayı çağırır', async () => {
    const api = mockApi({
      '/economy': () => ok(economy),
      '/news': () => ok(newsList([newsItem])),
      '/technology': () => ok(newsList([newsItem])),
    })
    renderApp('/ekonomi')
    await screen.findByText('Deneme haberi')
    expect(api.last('/news')?.searchParams.get('category')).toBe('economy')

    await userEvent.click(screen.getByRole('link', { name: 'Teknoloji' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Güvenlik' }))
    await waitFor(() =>
      expect(api.last('/technology')?.searchParams.get('topic')).toBe('security'),
    )
  })
})
