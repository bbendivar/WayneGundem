import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getFeed } from '@/services/api'
import { ApiError } from '@/services/client'
import { feedKey } from './queries'

/** Site veya RSS adresindeki akışı bulur; bulunan akış bölüm açılınca yeniden istenmez. */
export function useFeedLookup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (url: string) => getFeed(url),
    onSuccess: (result) => queryClient.setQueryData(feedKey(result.data.url), result),
  })
}

/** Kaynağın kendi hatası ("RSS akışı bulunamadı") genel mesajdan daha açıklayıcıdır. */
export const lookupMessage = (error: Error) =>
  (error instanceof ApiError && error.sources[0]?.message) || error.message
