import { beforeEach, describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()

vi.mock('./featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('./session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const { requireAppSession } = await import('./appUser.server')

// The summary the app shell receives.
const requireAppUser = async (request: Request, env: Env) =>
  (await requireAppSession(request, env)).user

const request = new Request('https://geoswap.io/convert')
const env = {} as Env

describe('requireAppSession', () => {
  beforeEach(() => {
    isAuthEnabled.mockReset()
    getSession.mockReset()
  })

  it('responds 404 without reading the session while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(requireAppUser(request, env)).rejects.toMatchObject({
      status: 404
    })
    expect(getSession).not.toHaveBeenCalled()
  })

  it('redirects an anonymous visitor to login', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce(null)

    const response = (await requireAppUser(request, env).catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/login')
  })

  it('returns only the user summary the app shell needs', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      session: { id: 'session-1', token: 'secret-token' },
      user: {
        id: 'user-1',
        email: 'pro@example.com',
        name: 'Pro User',
        tier: 'pro'
      }
    })

    await expect(requireAppUser(request, env)).resolves.toEqual({
      email: 'pro@example.com',
      name: 'Pro User',
      tier: 'pro',
      sidebar: 'expanded',
      extensionStore: 'chrome'
    })
  })

  it('adds the account id for pages that read the user’s own records', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: 'user-1', email: 'a@example.com', name: 'A', tier: 'pro' }
    })

    await expect(requireAppSession(request, env)).resolves.toMatchObject({
      user: { email: 'a@example.com', tier: 'pro' },
      userId: 'user-1'
    })
  })

  it('points Firefox users at the Firefox add-on', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { email: 'a@example.com', name: 'A', tier: 'pro' }
    })

    const firefox = new Request('https://geoswap.io/convert', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0'
      }
    })

    await expect(requireAppUser(firefox, env)).resolves.toMatchObject({
      extensionStore: 'firefox'
    })
  })

  it('returns the collapsed sidebar preference from the cookie', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { email: 'a@example.com', name: 'A', tier: 'pro' }
    })

    const withCookie = new Request('https://geoswap.io/history', {
      headers: { Cookie: 'theme=dark; geoswap-sidebar=collapsed' }
    })

    await expect(requireAppUser(withCookie, env)).resolves.toMatchObject({
      sidebar: 'collapsed'
    })
  })

  it('fails closed to the free tier for unknown tiers', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { email: 'a@example.com', name: 'A', tier: 'enterprise' }
    })

    await expect(requireAppUser(request, env)).resolves.toMatchObject({
      tier: 'free'
    })
  })
})
