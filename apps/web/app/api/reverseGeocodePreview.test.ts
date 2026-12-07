import { createCloudflareContext } from '@/lib/cloudflare.server'
import { issuePreviewToken } from '@/lib/geocode/preview.server'
import type { GeocodeStore } from '@/lib/geocode/store.server'
import type { ReverseGeocoder } from '@/lib/geocode/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const isLocationPreviewEnabled = vi.fn()
const reverse = vi.fn()
let poolUsed = 0

vi.mock('@/lib/featureFlags.server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/featureFlags.server')>()),
  isLocationPreviewEnabled: (env: Env, request: Request) =>
    isLocationPreviewEnabled(env, request)
}))

vi.mock('@/lib/db.server', () => ({ createDb: () => ({}) }))

vi.mock('@/lib/geocode/provider.server', () => ({
  geocoderFor: (): ReverseGeocoder => ({ id: 'fake', reverse })
}))

vi.mock('@/lib/geocode/store.server', () => ({
  createGeocodeStore: (): Partial<GeocodeStore> => ({
    reservePool: async (_pool, _period, units, limit) =>
      poolUsed + units > limit ? null : (poolUsed += units),
    refundPool: async (_pool, _period, units) => {
      poolUsed -= units
    },
    readCache: async () => [],
    writeCache: async () => undefined
  })
}))

const { loader } = await import('./reverseGeocodePreview')

const secret = 'a'.repeat(32)
const ip = '192.0.2.1'
const limit = vi.fn()
const env = {
  BETTER_AUTH_SECRET: secret,
  GEOCODE_PREVIEW_LIMITER: { limit } as unknown as RateLimit
} as Env

const homepageHeaders = {
  'sec-fetch-site': 'same-origin',
  referer: 'https://geoswap.io/',
  'cf-connecting-ip': ip
}

const lookup = async ({
  query = 'lat=30.04&lon=31.24',
  headers = homepageHeaders as Record<string, string>,
  token,
  origin = 'https://geoswap.io',
  cloudflareEnv = env
}: {
  query?: string
  headers?: Record<string, string>
  token?: string
  origin?: string
  cloudflareEnv?: Env
} = {}) => {
  const t =
    token ??
    (await issuePreviewToken(secret, new URL(origin).host, ip, new Date()))

  const request = new Request(
    `${origin}/api/reverse-geocode/preview?${query}&t=${encodeURIComponent(t)}`,
    { headers }
  )

  return loader({
    request,
    url: new URL(request.url),
    context: createCloudflareContext(cloudflareEnv, {} as ExecutionContext),
    params: {}
  } as never)
}

beforeEach(() => {
  isLocationPreviewEnabled.mockReset().mockResolvedValue(true)
  limit.mockReset().mockResolvedValue({ success: true })
  reverse.mockReset().mockResolvedValue({
    label: 'Bulaq Abu al Ila, Cairo, Al Qahirah, Egypt',
    locality: 'Bulaq Abu al Ila',
    city: 'Cairo',
    region: 'Al Qahirah',
    regionCode: 'EG-C',
    country: 'Egypt',
    countryCode: 'EG',
    postcode: '11519',
    street: null,
    housenumber: null
  })
  poolUsed = 0
})

describe('GET /api/reverse-geocode/preview', () => {
  it('answers the homepage with a city-level place, without CORS', async () => {
    const response = await lookup()

    expect(response.status).toBe(200)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=3600')
    await expect(response.json()).resolves.toEqual({
      place: expect.objectContaining({
        label: 'Cairo, Egypt',
        locality: null,
        postcode: null
      })
    })
    expect(limit).toHaveBeenCalledWith({ key: ip })
    expect(poolUsed).toBe(1)
  })

  it('is not found on a host that is not GeoSwap’s, without asking the flag', async () => {
    const response = await lookup({
      origin: 'https://geoswap-web.mttwllms.workers.dev'
    })

    expect(response.status).toBe(404)
    expect(isLocationPreviewEnabled).not.toHaveBeenCalled()
  })

  it('is not found with the flag off', async () => {
    isLocationPreviewEnabled.mockResolvedValueOnce(false)

    expect((await lookup()).status).toBe(404)
  })

  it.each([
    ['another site', { ...homepageHeaders, 'sec-fetch-site': 'cross-site' }],
    [
      'the signed-in app',
      { ...homepageHeaders, referer: 'https://geoswap.io/app/convert' }
    ],
    ['a script with no fetch metadata', { 'cf-connecting-ip': ip }]
  ])('refuses a request from %s', async (_case, headers) => {
    const response = await lookup({ headers })

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'forbidden' }
    })
    expect(limit).not.toHaveBeenCalled()
  })

  it('refuses a bad token before the rate limit or provider', async () => {
    const response = await lookup({ token: '123.abc' })

    expect(response.status).toBe(403)
    expect(limit).not.toHaveBeenCalled()
    expect(reverse).not.toHaveBeenCalled()
  })

  it('refuses a token issued to another IP', async () => {
    const response = await lookup({
      headers: { ...homepageHeaders, 'cf-connecting-ip': '192.0.2.99' }
    })

    expect(response.status).toBe(403)
  })

  it('answers 429 once the IP is over its limit', async () => {
    limit.mockResolvedValueOnce({ success: false })

    const response = await lookup()

    expect(response.status).toBe(429)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'rate_limited' }
    })
    expect(reverse).not.toHaveBeenCalled()
  })

  it('fails closed without the rate-limit binding', async () => {
    const response = await lookup({
      cloudflareEnv: { BETTER_AUTH_SECRET: secret } as Env
    })

    expect(response.status).toBe(503)
    expect(reverse).not.toHaveBeenCalled()
  })

  it('answers 422 for a bad coordinate', async () => {
    const response = await lookup({ query: 'lat=91&lon=31' })

    expect(response.status).toBe(422)
    expect(poolUsed).toBe(0)
  })

  it('answers 503 once the month’s pool is spent', async () => {
    poolUsed = 5_000

    const response = await lookup()

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'preview_unavailable' }
    })
    expect(reverse).not.toHaveBeenCalled()
  })
})
