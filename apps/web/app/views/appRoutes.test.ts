import { beforeEach, describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const routes = {
  '/convert': await import('./convert'),
  '/history': await import('./history'),
  '/account': await import('./account')
}

const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }

const runLoader = (path: keyof typeof routes) =>
  routes[path].loader({
    request: new Request(`https://geoswap.io${path}`),
    context,
    params: {}
  } as never)

describe.each(Object.keys(routes) as (keyof typeof routes)[])(
  '%s loader',
  (path) => {
    beforeEach(() => {
      isAuthEnabled.mockReset()
      getSession.mockReset()
    })

    it('stays hidden while web auth is disabled', async () => {
      isAuthEnabled.mockResolvedValueOnce(false)

      await expect(runLoader(path)).rejects.toMatchObject({ status: 404 })
      expect(getSession).not.toHaveBeenCalled()
    })

    it('redirects an anonymous user to login', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce(null)

      const response = (await runLoader(path).catch(
        (error) => error as Response
      )) as Response

      expect(response.status).toBe(302)
      expect(response.headers.get('Location')).toBe('/login')
    })

    it('returns the signed-in user for the app shell', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({
        user: {
          id: '1',
          email: 'free@example.com',
          name: 'Free User',
          tier: 'free'
        }
      })

      await expect(runLoader(path)).resolves.toMatchObject({
        user: { email: 'free@example.com', name: 'Free User', tier: 'free' }
      })
    })
  }
)
