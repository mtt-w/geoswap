import { createCloudflareContext } from '@/lib/cloudflare.server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const { loader, meta } = await import('./bulk')
const { loader: appBulkLoader } = await import('./appBulkRedirect')
const { middleware } = await import('./appLayout')

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runPublicLoader = (headers: Record<string, string> = {}) =>
  loader({
    request: new Request('https://geoswap.io/bulk', { headers }),
    context,
    params: {}
  } as never)

const runAppBulkLoader = async (search = '') => {
  const request = new Request(`https://geoswap.io/app/bulk${search}`)
  const args = {
    request,
    url: new URL(request.url),
    context,
    params: {}
  } as never

  await middleware[0](args, async () => new Response())
  return await appBulkLoader(args)
}

describe('/bulk', () => {
  beforeEach(() => {
    isAuthEnabled.mockReset()
    getSession.mockReset()
  })

  it('is a public page, outside the signed-in app', async () => {
    const { default: config } = await import('../routes')

    expect(config.find((route) => route.path === '/bulk')?.file).toBe(
      'views/bulk.tsx'
    )
    expect(
      config.find((route) => route.path === '/api/convert/bulk')
    ).toBeUndefined()
  })

  it.each([true, false])(
    'loads all 16 conversion formats with auth %s without checking session',
    async (authEnabled) => {
      isAuthEnabled.mockResolvedValueOnce(authEnabled)

      const result = await runPublicLoader()

      expect(result.authEnabled).toBe(authEnabled)
      expect(result.formatOptions).toHaveLength(16)
      expect(result.formatOptions).toContainEqual({
        label: 'Decimal Degrees',
        value: 'DD'
      })
      expect(getSession).not.toHaveBeenCalled()
    }
  )

  it('offers the visitor’s own browser store', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(
      runPublicLoader({
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'
      })
    ).resolves.toMatchObject({ preferredStore: 'firefox' })
  })

  it('has its own title, description and canonical URL', () => {
    const tags = meta({} as never)

    expect(tags).toEqual(
      expect.arrayContaining([
        { title: 'Bulk conversion | GeoSwap' },
        { name: 'description', content: expect.any(String) },
        {
          tagName: 'link',
          rel: 'canonical',
          href: 'https://geoswap.io/bulk'
        }
      ])
    )
  })
})

describe('/app/bulk redirect', () => {
  beforeEach(() => {
    isAuthEnabled.mockReset()
    getSession.mockReset()
  })

  it('stays hidden while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(runAppBulkLoader()).rejects.toMatchObject({ status: 404 })
    expect(getSession).not.toHaveBeenCalled()
  })

  it('redirects a signed-in user permanently to /bulk, preserving query', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'user@example.com', name: 'Tester', tier: 'free' }
    })

    const response = (await runAppBulkLoader('?source=nav')) as Response

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe('/bulk?source=nav')
  })
})
