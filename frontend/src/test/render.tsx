import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { routes } from '@/app/router'
import { SettingsProvider } from '@/app/settings-provider'
import { ThemeProvider } from '@/app/theme-provider'
import { ok } from './fixtures'

type Handler = (url: URL) => Response | Promise<Response>

/** fetch'i API yoluna göre sahte yanıtlarla değiştirir ve istenen adresleri kaydeder. */
export function mockApi(handlers: Record<string, Handler>) {
  const requests: URL[] = []
  vi.stubGlobal('fetch', (input: string) => {
    const url = new URL(input)
    requests.push(url)
    const path = url.pathname.replace('/api/v1', '')
    const handler =
      handlers[path] ??
      (path === '/providers/status' ? () => ok({ providers: [] }) : undefined)
    if (!handler) return Promise.reject(new Error(`Beklenmeyen istek: ${path}`))
    return Promise.resolve(handler(url))
  })
  return {
    last: (path: string) => requests.filter((url) => url.pathname.endsWith(path)).at(-1),
    count: (path: string) => requests.filter((url) => url.pathname.endsWith(path)).length,
  }
}

export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsProvider>
          <RouterProvider router={router} />
        </SettingsProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
  return router
}
