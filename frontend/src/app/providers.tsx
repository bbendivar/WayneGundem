import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '@/services/client'
import { SettingsProvider } from './settings-provider'
import { ThemeProvider } from './theme-provider'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      // Yalnızca bağlantı kopmaları yeniden denenir; API hataları hemen gösterilir.
      retry: (count, error) =>
        count < 1 && error instanceof ApiError && error.code === 'network_error',
    },
  },
})

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsProvider>{children}</SettingsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
