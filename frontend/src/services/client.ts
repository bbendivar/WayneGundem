import type { z } from 'zod'
import { envelopeSchema, type SourceStatus } from '@/types/api'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8080/api/v1').replace(
  /\/+$/,
  '',
)
const TIMEOUT_MS = 25_000

export type QueryParams = Record<string, string | number | undefined>
export type ApiResult<T> = { data: T; sources: SourceStatus[] }

export class ApiError extends Error {
  readonly code: string
  readonly status: number | null
  readonly sources: SourceStatus[]

  constructor(
    code: string,
    message: string,
    status: number | null = null,
    sources: SourceStatus[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.sources = sources
  }
}

export function buildUrl(path: string, params: QueryParams = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return `${BASE_URL}${path}${query ? `?${query}` : ''}`
}

export async function apiGet<T>(
  path: string,
  schema: z.ZodType<T>,
  params?: QueryParams,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  let status: number
  let body: string
  try {
    const response = await fetch(buildUrl(path, params), {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { Accept: 'application/json' },
    })
    status = response.status
    body = await response.text()
  } catch (error) {
    if (signal?.aborted) throw error
    if (timeout.aborted) {
      throw new ApiError('timeout', 'Sunucu zamanında yanıt vermedi.')
    }
    throw new ApiError('network_error', 'Sunucuya bağlanılamadı. Backend çalışıyor mu?')
  }

  const envelope = envelopeSchema.safeParse(parseJson(body))
  if (!envelope.success) {
    throw new ApiError('invalid_response', 'Sunucudan beklenmeyen bir yanıt geldi.', status)
  }
  const { data, meta, error } = envelope.data
  if (error) throw new ApiError(error.code, error.message, status, meta.sources)

  const parsed = schema.safeParse(data)
  if (!parsed.success || status >= 400) {
    throw new ApiError(
      'invalid_response',
      'Sunucudan beklenmeyen bir yanıt geldi.',
      status,
      meta.sources,
    )
  }
  return { data: parsed.data, sources: meta.sources }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
