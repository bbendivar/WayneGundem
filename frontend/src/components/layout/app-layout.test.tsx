import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { emptyDashboard, ok } from '@/test/fixtures'
import { mockApi, renderApp } from '@/test/render'

describe('uygulama çerçevesi', () => {
  it('çekmece Escape ile ve sayfa seçilince kapanır', async () => {
    mockApi({ '/dashboard': () => ok(emptyDashboard) })
    const router = renderApp('/')
    const open = screen.getByRole('button', { name: 'Menüyü aç' })

    await userEvent.click(open)
    expect(screen.getByRole('dialog', { name: 'GÜNDEM' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await userEvent.click(open)
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('link', { name: 'Kaynak durumu' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/kaynaklar')
  })

  it('tema seçimini uygular ve saklar', async () => {
    mockApi({})
    renderApp('/olmayan-sayfa')
    expect(screen.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Koyu tema' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('gundem-tema')).toBe('dark')
    await userEvent.click(screen.getByRole('button', { name: 'Açık tema' }))
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
