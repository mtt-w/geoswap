import { appEntryPath } from '@/lib/appEntry'
import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const routes = {
  '/login': await import('./login'),
  '/signup': await import('./signup')
}

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runLoader = (path: keyof typeof routes) =>
  routes[path].loader({
    request: new Request(`https://geoswap.io${path}`),
    context,
    params: {}
  } as never)

describe('app entry', () => {
  it('lands signed-in users on Convert', () => {
    expect(appEntryPath).toBe('/convert')
  })
})

describe.each(Object.keys(routes) as (keyof typeof routes)[])(
  '%s loader',
  (path) => {
    it('sends an already signed-in user into the app', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({ user: { email: 'a@example.com' } })

      const response = (await runLoader(path).catch(
        (error) => error as Response
      )) as Response

      expect(response.status).toBe(302)
      expect(response.headers.get('Location')).toBe('/convert')
    })

    it('shows the form to an anonymous visitor', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce(null)

      await expect(runLoader(path)).resolves.toBeNull()
    })
  }
)
