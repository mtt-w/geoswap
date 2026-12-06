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
  '/signup': await import('./signup'),
  '/forgot-password': await import('./forgotPassword')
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

describe('/reset-password loader', async () => {
  const resetPassword = await import('./resetPassword')

  const runResetLoader = (search: string) =>
    resetPassword.loader({
      request: new Request(`https://geoswap.io/reset-password${search}`),
      context,
      params: {}
    } as never)

  it('hands the emailed token to the form', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)

    await expect(runResetLoader('?token=t1')).resolves.toEqual({ token: 't1' })
  })

  it.each(['?error=INVALID_TOKEN', '?token=t1&error=INVALID_TOKEN', ''])(
    'shows the expired-link message for %j',
    async (search) => {
      isAuthEnabled.mockResolvedValueOnce(true)

      await expect(runResetLoader(search)).resolves.toEqual({ token: null })
    }
  )

  it('is not found while auth is off', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    const response = (await runResetLoader('?token=t1').catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(404)
  })
})
