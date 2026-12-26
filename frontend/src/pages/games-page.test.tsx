import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { gamePrice, giveaway, ok } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

describe('oyunlar', () => {
  it('ücretsiz oyunda kaynağa etkin bağlantı verir', async () => {
    mockApi({ '/games/free': () => ok({ items: [giveaway] }) })
    renderApp('/oyunlar?tab=ucretsiz')
    expect(await screen.findByRole('link', { name: 'GamerPower' })).toHaveAttribute(
      'href',
      'https://gp.example/deneme',
    )
  })

  it('fiyat aramasında en düşük fiyatı ve tarihini gösterir', async () => {
    const api = mockApi({ '/games/search': () => ok({ games: [], prices: [gamePrice] }) })
    const router = renderApp('/oyunlar?tab=fiyat')
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Oyun fiyatı ara' }),
      'deneme{Enter}',
    )
    expect(await screen.findByText('En düşük: $4,99 (28 Kasım 2025)')).toBeInTheDocument()
    expect(screen.getByText('$9,99')).toBeInTheDocument()
    expect(screen.getByText(/Tam fiyat geçmişi mevcut değildir/)).toBeInTheDocument()
    expect(api.last('/games/search')?.search).toBe('?q=deneme')
    expect(router.state.location.search).toBe('?tab=fiyat&q=deneme')
  })

  it('yüklenemeyen görselin yerine yer tutucu koyar', async () => {
    mockApi({
      '/games/free': () => ok({ items: [{ ...giveaway, image_url: 'https://gp.example/x.jpg' }] }),
    })
    renderApp('/oyunlar?tab=ucretsiz')
    await screen.findByText('Deneme oyunu')
    const image = document.querySelector('main li img')!
    expect(image).toHaveAttribute('loading', 'lazy')
    fireEvent.error(image)
    expect(document.querySelector('main li img')).toBeNull()
  })
})
