import { createCloudflareContext } from '@/lib/cloudflare.server'
import type { GeocodeStore } from '@/lib/geocode/store.server'
import type { ReverseGeocoder } from '@/lib/geocode/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getSession = vi.fn()
const isAuthEnabled = vi.fn()
const reverse = vi.fn()
let configured = true
let used = 0

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/db.server', () => ({ createDb: () => ({}) }))

vi.mock('@/lib/geocode/provider.server', () => ({
  geocoderFor: (): ReverseGeocoder | null =>
    configured ? { id: 'fake', reverse } : null
}))

vi.mock('@/lib/geocode/store.server', () => ({
  createGeocodeStore: (): GeocodeStore => ({
    reserve: async (_user, _period, units, limit) =>
      used + units > limit ? null : (used += units),
    refund: async (_user, _period, units) => {
      used -= units
    },
    used: async () => used,
    reservePool: async () => null,
    refundPool: async () => undefined,
    readCache: async () => [],
    writeCache: async () => undefined
  })
}))

const { loader, parseReverseRequest } = await import('./reverseGeocode')

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const lookup = (query: string) => {
  const request = new Request(`https://geoswap.io/api/reverse-geocode?${query}`)
  return loader({
    request,
    url: new URL(request.url),
    context,
    params: {}
  } as never)
}

const signIn = (tier: string) =>
  getSession.mockResolvedValueOnce({
    user: { id: 'user-1', email: 'a@b.c', name: 'A', tier }
  })

beforeEach(() => {
  isAuthEnabled.mockResolvedValue(true)
  reverse.mockReset().mockResolvedValue({
    label: 'Giza, Giza Governorate, Egypt',
    locality: 'Giza',
    city: null,
    region: 'Giza Governorate',
    regionCode: 'EG-GZ',
    country: 'Egypt',
    countryCode: 'EG',
    postcode: null,
    street: null,
    housenumber: null
  })
  configured = true
  used = 0
})

describe('GET /api/reverse-geocode', () => {
  it('returns 404 while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(404)
    expect(getSession).not.toHaveBeenCalled()
  })

  it('rejects an anonymous request with 401, readable cross-origin', async () => {
    getSession.mockResolvedValueOnce(null)

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(401)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'unauthenticated' }
    })
  })

  it('rejects a free user with 403 before any lookup', async () => {
    signIn('free')

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'tier_required', required: 'pro', current: 'free' }
    })
    expect(reverse).not.toHaveBeenCalled()
  })

  it('returns 503 when the account check itself fails', async () => {
    getSession.mockRejectedValueOnce(new Error('db down'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'account_check_failed' }
    })
    log.mockRestore()
  })

  it.each(['pro', 'team'])(
    'answers a %s user with the place and usage',
    async (tier) => {
      signIn(tier)

      const response = await lookup('lat=30.0444&lon=31.2357')

      expect(response.status).toBe(200)
      expect(response.headers.get('Cache-Control')).toBe(
        'private, max-age=86400'
      )
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      await expect(response.json()).resolves.toMatchObject({
        place: { label: 'Giza, Giza Governorate, Egypt', countryCode: 'EG' },
        detail: 'locality',
        usage: { used: 1, limit: 10_000 }
      })
    }
  )

  it('returns 429 with the reset time once the month is spent', async () => {
    signIn('pro')
    used = 10_000

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(429)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'quota_exceeded', used: 10_000, limit: 10_000 }
    })
  })

  it('returns 503 when no provider is configured', async () => {
    signIn('pro')
    configured = false

    const response = await lookup('lat=30&lon=31')

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'geocoder_unavailable' }
    })
  })

  it('returns 422 for a bad coordinate', async () => {
    signIn('pro')

    const response = await lookup('lat=91&lon=31')

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_request' }
    })
    expect(used).toBe(0)
  })
})

describe('parseReverseRequest', () => {
  const parse = (query: string) =>
    parseReverseRequest(
      new URL(`https://geoswap.io/api/reverse-geocode?${query}`)
    )

  it('reads lat, lon and the default detail', () => {
    expect(parse('lat=-33.8678&lon=151.2073')).toEqual({
      point: { lat: -33.8678, lon: 151.2073 },
      detail: 'locality'
    })
  })

  it.each([
    'lon=31',
    'lat=30',
    'lat=&lon=',
    'lat=abc&lon=31',
    'lat=30&lon=181',
    'lat=Infinity&lon=31',
    'lat=30&lon=31&detail=street'
  ])('rejects %s', (query) => {
    expect(() => parse(query)).toThrow(
      expect.objectContaining({ code: 'invalid_request', status: 422 })
    )
  })
})
