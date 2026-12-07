import { createCloudflareContext } from '@/lib/cloudflare.server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const homepagePreviewToken = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/geocode/preview.server', () => ({
  homepagePreviewToken: (env: Env, request: Request) =>
    homepagePreviewToken(env, request)
}))

const { loader, meta } = await import('./publicConvert')

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runLoader = (headers: Record<string, string> = {}) =>
  loader({
    request: new Request('https://geoswap.io/convert', { headers }),
    context,
    params: {}
  } as never)

describe('/convert', () => {
  beforeEach(() => {
    isAuthEnabled.mockReset()
    homepagePreviewToken.mockReset().mockResolvedValue(null)
  })

  it('is a public page, outside the signed-in app', async () => {
    const { default: config } = await import('../routes')

    expect(config.find((route) => route.path === '/convert')?.file).toBe(
      'views/publicConvert.tsx'
    )
  })

  // It needs no account, so the auth flag only changes the nav.
  it.each([true, false])('loads with auth %s', async (authEnabled) => {
    isAuthEnabled.mockResolvedValueOnce(authEnabled)

    await expect(runLoader()).resolves.toMatchObject({ authEnabled })
  })

  it('passes on the location preview token', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)
    homepagePreviewToken.mockResolvedValueOnce('123.abc')

    await expect(runLoader()).resolves.toMatchObject({
      locationToken: '123.abc'
    })
  })

  it('offers the visitor’s own browser store', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(
      runLoader({
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'
      })
    ).resolves.toMatchObject({ preferredStore: 'firefox' })
  })

  it('has its own title, description and canonical URL', () => {
    const tags = meta({} as never)

    expect(tags).toEqual(
      expect.arrayContaining([
        { title: 'Coordinate converter | GeoSwap' },
        { name: 'description', content: expect.any(String) },
        {
          tagName: 'link',
          rel: 'canonical',
          href: 'https://geoswap.io/convert'
        }
      ])
    )
  })
})
