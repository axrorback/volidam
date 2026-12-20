import axios, { AxiosError, AxiosHeaders, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { getConfig } from '../config'
import { ApiError } from './errors'
import { tokens } from './tokens'

type Envelope<T> = { success: true; data: T; message?: string }
type ErrorEnvelope = { success: false; error?: { code: string; message: string; details?: unknown } }

let sessionExpiredHandler: (() => void) | null = null

/** Called once by the auth store; invoked when the refresh token is rejected. */
export function onSessionExpired(handler: () => void): void {
  sessionExpiredHandler = handler
}

let instance: AxiosInstance | null = null
let refreshing: Promise<string> | null = null

/**
 * Refresh the access token. Concurrent callers share one in-flight request so
 * a rotated refresh token is never presented twice (the backend treats reuse
 * of a rotated token as theft and revokes the whole session).
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = (async () => {
      const refresh = await tokens.getRefresh()
      if (!refresh) throw new ApiError('NO_SESSION', 'Not signed in', 401)
      try {
        const res = await axios.post<Envelope<{ access: string; refresh: string }>>(`${getConfig().apiUrl}/auth/refresh/`, { refresh }, { timeout: 15000 })
        tokens.setAccess(res.data.data.access)
        await tokens.setRefresh(res.data.data.refresh)
        return res.data.data.access
      } catch (e) {
        const status = (e as AxiosError).response?.status
        if (status === 401 || status === 400) {
          await tokens.clear()
          sessionExpiredHandler?.()
          throw new ApiError('SESSION_EXPIRED', 'Session expired', 401)
        }
        throw toApiError(e)
      }
    })().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e
  const err = e as AxiosError<ErrorEnvelope>
  const status = err.response?.status ?? 0
  const body = err.response?.data?.error
  if (!err.response) return new ApiError('NETWORK_ERROR', err.message || 'Network error', 0)
  return new ApiError(body?.code ?? 'HTTP_ERROR', body?.message ?? err.message, status, body?.details)
}

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean }

export function http(): AxiosInstance {
  if (instance) return instance
  const client = axios.create({ baseURL: getConfig().apiUrl, timeout: 20000 })
  client.interceptors.request.use((config) => {
    const token = tokens.getAccess()
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
    config.headers.set('X-Client-App', getConfig().app)
    return config
  })
  client.interceptors.response.use(
    (res) => res,
    async (error: AxiosError<ErrorEnvelope>) => {
      const config = error.config as RetryConfig | undefined
      if (error.response?.status === 401 && config && !config._retried && !config.url?.includes('/auth/')) {
        config._retried = true
        const token = await refreshAccessToken()
        config.headers = AxiosHeaders.from(config.headers)
        config.headers.set('Authorization', `Bearer ${token}`)
        return client(config)
      }
      throw toApiError(error)
    },
  )
  instance = client
  return client
}

/** Test hook: drop the cached instance (e.g. after reconfiguring). */
export function resetHttp(): void {
  instance = null
}

async function unwrap<T>(p: Promise<{ data: Envelope<T> | '' }>): Promise<T> {
  const res = await p
  return (res.data ? res.data.data : undefined) as T
}

export const api = {
  get: <T>(url: string, params?: Record<string, unknown>) => unwrap<T>(http().get(url, { params })),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => unwrap<T>(http().post(url, body, config)),
  patch: <T>(url: string, body?: unknown) => unwrap<T>(http().patch(url, body)),
  delete: <T = void>(url: string) => unwrap<T>(http().delete(url)),
  /** multipart upload (React Native FormData with {uri, name, type} file parts) */
  upload: <T>(url: string, form: FormData, config?: AxiosRequestConfig) =>
    unwrap<T>(http().post(url, form, { ...config, headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })),
}
