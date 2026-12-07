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

// Pages that send a signed-in visitor into the app.
const routes = {
  '/login': await import('./login'),
  '/signup': await import('./signup')
}

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runLoader = (path: keyof typeof routes, search = '') =>
  routes[path].loader({
    request: new Request(`https://geoswap.io${path}${search}`),
    context,
    params: {}
  } as never)

describe('app entry', () => {
  it('lands signed-in users on Convert', () => {
    expect(appEntryPath).toBe('/app/convert')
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
      expect(response.headers.get('Location')).toBe('/app/convert')
    })

    it('shows the form to an anonymous visitor', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce(null)

      await expect(runLoader(path)).resolves.not.toBeInstanceOf(Response)
    })
  }
)

// Emailed verification links land on /login: signed in when they work, with
// ?error= when they don't.
describe('/login verification errors', () => {
  it.each([
    ['', null],
    ['?error=TOKEN_EXPIRED', 'expired'],
    ['?error=INVALID_TOKEN', 'invalid'],
    ['?error=USER_NOT_FOUND', 'invalid']
  ])('reads %j as %j', async (search, verificationError) => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce(null)

    await expect(runLoader('/login', search)).resolves.toEqual({
      googleError: null,
      verificationError
    })
  })
})

// Continue with Google never links to an existing account by email, and the
// OAuth callback sends that and other Google failures back here.
describe('/login Google errors', () => {
  it.each([
    ['account_not_linked', 'not-linked'],
    ['access_denied', 'cancelled'],
    ['state_mismatch', 'failed']
  ])(
    'reads %j as %j, not a bad verification link',
    async (code, googleError) => {
      isAuthEnabled.mockResolvedValueOnce(true)

      await expect(runLoader('/login', `?error=${code}`)).resolves.toEqual({
        googleError,
        verificationError: null
      })
    }
  )
})

// On a shared browser another account can be signed in when a failed link
// lands, and the error must still show.
it('/login shows a verification error even when someone is signed in', async () => {
  isAuthEnabled.mockResolvedValueOnce(true)
  getSession.mockReset().mockResolvedValue({
    user: { email: 'a@example.com' }
  })

  await expect(runLoader('/login', '?error=TOKEN_EXPIRED')).resolves.toEqual({
    googleError: null,
    verificationError: 'expired'
  })
  getSession.mockReset()
})

describe('/forgot-password loader', async () => {
  const forgotPassword = await import('./forgotPassword')

  // A signed-in user reaches it from an expired reset link.
  it('shows the form whether or not the visitor is signed in', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)

    await expect(
      forgotPassword.loader({
        request: new Request('https://geoswap.io/forgot-password'),
        context,
        params: {}
      } as never)
    ).resolves.toBeNull()
    expect(getSession).not.toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://geoswap.io/forgot-password' }),
      expect.anything()
    )
  })
})

describe('/reset-password loaders', async () => {
  const resetPassword = await import('./resetPassword')

  const runResetLoader = (search: string) =>
    resetPassword.loader({
      request: new Request(`https://geoswap.io/reset-password${search}`),
      context,
      params: {}
    } as never)

  // The token lives in the fragment, which only the browser sees.
  const runClientLoader = async (url: string) => {
    const location = new URL(url)
    const replaceState = vi.fn()
    vi.stubGlobal('window', {
      location,
      history: { state: { key: 'k' }, replaceState }
    })
    const data = await resetPassword.clientLoader({
      serverLoader: async () => null
    } as never)
    vi.unstubAllGlobals()

    return { data, replaceState }
  }

  it('reads the token from the fragment', async () => {
    const { data } = await runClientLoader(
      'https://geoswap.io/reset-password#token=t%2F1'
    )

    expect(data).toEqual({ token: 't/1' })
  })

  // The link only drops the token once it's spent (see forgetToken), so
  // loading the page again still finds it.
  it('keeps the token in the URL so a refresh still works', async () => {
    const url = 'https://geoswap.io/reset-password#token=t1'
    const first = await runClientLoader(url)
    const second = await runClientLoader(url)

    expect(first.replaceState).not.toHaveBeenCalled()
    expect(second.data).toEqual({ token: 't1' })
  })

  it('shows the expired-link message without a token', async () => {
    const { data } = await runClientLoader('https://geoswap.io/reset-password')

    expect(data).toEqual({ token: null })
  })

  it('never reads a token from the query string', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)

    await expect(runResetLoader('?token=t1')).resolves.toBeNull()
    await expect(
      runClientLoader('https://geoswap.io/reset-password?token=t1')
    ).resolves.toMatchObject({ data: { token: null } })
  })

  it('is not found while auth is off', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    const response = (await runResetLoader('').catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(404)
  })
})
