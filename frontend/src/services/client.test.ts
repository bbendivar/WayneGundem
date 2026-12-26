import { describe, expect, it, vi } from 'vitest'
import { fail, failedSource, newsItem, newsList, ok, okSource } from '@/test/fixtures'
import { newsListSchema } from '@/types/api'
import { ApiError, apiGet, buildUrl } from './client'

const respond = (response: Response) =>
  vi.stubGlobal('fetch', () => Promise.resolve(response))
const load = (signal?: AbortSignal) => apiGet('/news', newsListSchema, {}, signal)

describe('buildUrl', () => {
  it('boş parametreleri atlar, diğerlerini kodlar', () => {
    expect(buildUrl('/news', { q: 'çay & su', source: undefined, from: '', offset: 0 })).toBe(
      'http://127.0.0.1:8080/api/v1/news?q=%C3%A7ay+%26+su&offset=0',
    )
  })
})

describe('apiGet', () => {
  it('doğrulanmış veriyi ve kaynakları döndürür', async () => {
    respond(ok(newsList([newsItem])))
    const result = await load()
    expect(result.data.items[0].title).toBe('Deneme haberi')
    expect(result.sources).toEqual([okSource])
  })

  it('API hatasının kodunu, iletisini ve kaynaklarını taşır', async () => {
    respond(fail(502, 'upstream_unavailable', 'Kaynaklara ulaşılamadı.', [failedSource]))
    const error = await load().catch((reason: unknown) => reason)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      code: 'upstream_unavailable',
      message: 'Kaynaklara ulaşılamadı.',
      status: 502,
      sources: [failedSource],
    })
  })

  it.each([
    ['şemaya uymayan veri', () => ok(newsList([{ ...newsItem, category: 'yok' as never }]))],
    ['bozuk zarf', () => Response.json({ items: [] })],
    ['JSON olmayan gövde', () => new Response('<html>', { status: 500 })],
    ['hatasız ama verisiz yanıt', () => ok(null)],
  ])('geçersiz yanıtı reddeder: %s', async (_name, response) => {
    respond(response())
    await expect(load()).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('bağlantı hatasını ayırt eder', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
    await expect(load()).rejects.toMatchObject({ code: 'network_error' })
  })

  const hangingFetch = (_url: string, { signal }: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason as Error))
    })

  it('zaman aşımını bildirir', async () => {
    const timeout = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal)
    vi.stubGlobal('fetch', hangingFetch)
    const result = load()
    timeout.abort()
    await expect(result).rejects.toMatchObject({ code: 'timeout' })
  })

  it('çağıranın iptalini API hatasına çevirmez', async () => {
    vi.stubGlobal('fetch', hangingFetch)
    const controller = new AbortController()
    const result = load(controller.signal)
    controller.abort()
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  })
})
