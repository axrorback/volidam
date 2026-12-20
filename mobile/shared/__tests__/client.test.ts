import { AxiosHeaders } from 'axios'
import axios from 'axios'
import { api, configure, http, refreshAccessToken, resetHttp, tokens, ApiError, errorMessage } from '../src'

beforeEach(async () => {
  configure({ apiUrl: 'https://api.test/api/v1/', wsUrl: 'wss://api.test', app: 'customer' })
  resetHttp()
  await tokens.clear()
  jest.restoreAllMocks()
})

function adapterReturning(handler: (url: string, headers: AxiosHeaders) => { status: number; data: unknown }) {
  http().defaults.adapter = (config) => {
    const { status, data } = handler(config.url ?? '', AxiosHeaders.from(config.headers))
    const response = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) return Promise.reject(Object.assign(new Error(`HTTP ${status}`), { isAxiosError: true, config, response }))
    return Promise.resolve(response)
  }
}

describe('api client', () => {
  it('strips the trailing slash from the configured URL and unwraps envelopes', async () => {
    tokens.setAccess('a1')
    const seen: string[] = []
    adapterReturning((url, headers) => {
      seen.push(`${url}|${headers.get('Authorization')}|${headers.get('X-Client-App')}`)
      return { status: 200, data: { success: true, data: { id: 1 } } }
    })
    expect(http().defaults.baseURL).toBe('https://api.test/api/v1')
    await expect(api.get('/catalog/home/')).resolves.toEqual({ id: 1 })
    expect(seen[0]).toBe('/catalog/home/|Bearer a1|customer')
  })

  it('maps error envelopes and translates known codes', async () => {
    adapterReturning(() => ({ status: 409, data: { success: false, error: { code: 'OFFER_EXPIRED', message: 'Offer expired' } } }))
    const err = (await api.post('/x/').then(() => null, (e: unknown) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('OFFER_EXPIRED')
    expect(errorMessage(err)).toBe('Taklif muddati tugadi.')
  })

  it('refreshes once for concurrent 401s and retries with the new token', async () => {
    await tokens.setRefresh('r1')
    tokens.setAccess('expired')
    const post = jest.spyOn(axios, 'post').mockResolvedValue({ data: { success: true, data: { access: 'a2', refresh: 'r2' } } })
    adapterReturning((_url, headers) =>
      headers.get('Authorization') === 'Bearer a2'
        ? { status: 200, data: { success: true, data: 'ok' } }
        : { status: 401, data: { success: false, error: { code: 'NOT_AUTHENTICATED', message: 'expired' } } },
    )
    const results = await Promise.all([api.get('/a/'), api.get('/b/'), api.get('/c/')])
    expect(results).toEqual(['ok', 'ok', 'ok'])
    expect(post).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith('https://api.test/api/v1/auth/refresh/', { refresh: 'r1' }, expect.anything())
    expect(await tokens.getRefresh()).toBe('r2')
  })

  it('clears the session when the refresh token is rejected', async () => {
    await tokens.setRefresh('stolen')
    jest.spyOn(axios, 'post').mockRejectedValue(Object.assign(new Error('401'), { isAxiosError: true, response: { status: 401, data: {} } }))
    await expect(refreshAccessToken()).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(await tokens.getRefresh()).toBeNull()
  })

  it('reports network failures distinctly', async () => {
    http().defaults.adapter = (config) => Promise.reject(Object.assign(new Error('Network Error'), { isAxiosError: true, config }))
    const err = (await api.get('/x/').then(() => null, (e: unknown) => e)) as ApiError
    expect(err.code).toBe('NETWORK_ERROR')
  })
})
