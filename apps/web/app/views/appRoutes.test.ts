import {
  cloudflareContext,
  createCloudflareContext
} from '@/lib/cloudflare.server'
import {
  normalizeCoordinatePreferences,
  type CoordinatePreferences
} from '@geoswap/core'
import { createMemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()
const getCoordinatePreferences = vi.fn<
  (env: Env, userId: string) => Promise<CoordinatePreferences>
>(async () => normalizeCoordinatePreferences({ coordinateOrder: 'xy' }))
const setCoordinatePreferences = vi.fn<
  (env: Env, userId: string, input: unknown) => Promise<CoordinatePreferences>
>(async () => normalizeCoordinatePreferences(null))

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const getSignInProviders = vi.fn<
  (env: Env, userId: string) => Promise<string[]>
>(async () => ['credential'])

vi.mock('@/lib/accountData.server', () => ({
  getSignInProviders: (env: Env, userId: string) =>
    getSignInProviders(env, userId)
}))

vi.mock('@/lib/preferences.server', () => ({
  getCoordinatePreferences: (env: Env, userId: string) =>
    getCoordinatePreferences(env, userId),
  setCoordinatePreferences: (env: Env, userId: string, input: unknown) =>
    setCoordinatePreferences(env, userId, input)
}))

const routes = {
  '/app/convert': await import('./convert'),
  '/app/history': await import('./history'),
  '/app/account': await import('./account'),
  '/app/preferences': await import('./preferences')
}

const { middleware } = await import('./appLayout')

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

// Runs a page the way the router does: the app layout's middleware first.
const runAppRoute = async <Result>(
  handler: (args: never) => Result,
  request: Request
) => {
  const args = {
    request,
    url: new URL(request.url),
    context,
    params: {}
  } as never
  await middleware[0](args, async () => new Response())
  return await handler(args)
}

const runLoader = (path: keyof typeof routes) =>
  runAppRoute<unknown>(
    routes[path].loader,
    new Request(`https://geoswap.io${path}`)
  )

describe('app layout', () => {
  const signedInPages = ['/app', ...Object.keys(routes), '/app/bulk']

  it('wraps every signed-in page', async () => {
    const { default: config } = await import('../routes')
    const appLayout = config.find(
      (route) => route.file === 'views/appLayout.tsx'
    )

    expect(appLayout?.children?.map((route) => route.path)).toEqual(
      signedInPages
    )
  })

  // Server middleware only runs when the router requests data, so a page
  // without a loader would skip the guard on client-side navigation.
  it.each(signedInPages)('gives %s a loader', async (path) => {
    const { default: config } = await import('../routes')
    const page = config
      .flatMap((route) => route.children ?? [])
      .find((route) => route.path === path)

    const module = await import(/* @vite-ignore */ `../${page?.file}`)
    expect(module.loader).toBeTypeOf('function')
  })
})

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

describe('/app', () => {
  const runIndex = async () => {
    const { loader } = await import('./appIndex')
    return runAppRoute<unknown>(loader, new Request('https://geoswap.io/app'))
  }

  beforeEach(() => {
    isAuthEnabled.mockReset()
    getSession.mockReset()
  })

  it('opens Convert for a signed-in user', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@example.com', name: 'A', tier: 'free' }
    })

    const response = (await runIndex()) as Response

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/app/convert')
  })

  it('sends an anonymous visitor to login first', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce(null)

    const response = (await runIndex().catch(
      (error) => error as Response
    )) as Response

    expect(response.headers.get('Location')).toBe('/login')
  })
})

describe('/app/account sign-in methods', () => {
  it.each([
    [['credential'], { hasPassword: true, hasGoogle: false }],
    [['google'], { hasPassword: false, hasGoogle: true }],
    [['credential', 'google'], { hasPassword: true, hasGoogle: true }]
  ])('reads %j as %j', async (providers, expected) => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: 'user-7', email: 'a@example.com', name: 'A', tier: 'free' }
    })
    getSignInProviders.mockResolvedValueOnce(providers)

    await expect(runLoader('/app/account')).resolves.toMatchObject(expected)
    expect(getSignInProviders).toHaveBeenLastCalledWith({}, 'user-7')
  })
})

describe('Convert map point access', () => {
  it.each([
    ['free', false],
    ['pro', true],
    ['unknown', false]
  ])('sets access for %s accounts', async (tier, canPickPoint) => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'user@example.com', name: 'User', tier }
    })
    await expect(runLoader('/app/convert')).resolves.toMatchObject({
      canPickPoint
    })
  })
})

describe.each(['/app/convert', '/app/preferences'] as const)(
  '%s preferences',
  (path) => {
    it('loads the signed-in user’s saved preferences', async () => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({
        user: { id: 'user-7', email: 'a@example.com', name: 'A', tier: 'free' }
      })

      await expect(runLoader(path)).resolves.toMatchObject({
        preferences: { coordinateOrder: 'xy' }
      })
      expect(getCoordinatePreferences).toHaveBeenLastCalledWith(
        context.get(cloudflareContext).env,
        'user-7'
      )
    })
  }
)

describe('Preferences action', () => {
  const runAction = (body: string, contentType = 'application/json') =>
    runAppRoute(
      routes['/app/preferences'].action,
      new Request('https://geoswap.io/app/preferences', {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body
      })
    )

  beforeEach(() => {
    isAuthEnabled.mockReset()
    getSession.mockReset()
    setCoordinatePreferences.mockClear()
  })

  const signIn = () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: 'user-7', email: 'a@example.com', name: 'A', tier: 'free' }
    })
  }

  it('saves the submitted preferences for the signed-in user', async () => {
    signIn()

    const result = await runAction(JSON.stringify({ basicPrecision: 'high' }))

    expect(result).toMatchObject({ data: { ok: true } })
    expect(setCoordinatePreferences).toHaveBeenCalledWith(
      context.get(cloudflareContext).env,
      'user-7',
      { basicPrecision: 'high' }
    )
  })

  it('redirects an anonymous visitor without saving', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce(null)

    const response = (await runAction('{}').catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(302)
    expect(setCoordinatePreferences).not.toHaveBeenCalled()
  })

  it.each([
    ['malformed JSON', '{', 'application/json'],
    ['a form post', 'basicPrecision=high', 'application/x-www-form-urlencoded']
  ])('rejects %s without saving', async (_, body, contentType) => {
    signIn()

    await expect(runAction(body, contentType)).resolves.toMatchObject({
      init: { status: 400 },
      data: { error: expect.any(String) }
    })
    expect(setCoordinatePreferences).not.toHaveBeenCalled()
  })

  it('reports a failed save instead of throwing', async () => {
    signIn()
    setCoordinatePreferences.mockRejectedValueOnce(new Error('db down'))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(runAction('{}')).resolves.toMatchObject({
      init: { status: 503 },
      data: { error: expect.any(String) }
    })
    consoleError.mockRestore()
  })
})

describe('Convert query navigation', () => {
  it('reads new coordinates and browser history without reloading the session', async () => {
    const loader = vi.fn(() => ({ canPickPoint: true }))
    const router = createMemoryRouter(
      [
        {
          path: '/app/convert',
          loader,
          shouldRevalidate: routes['/app/convert'].shouldRevalidate
        }
      ],
      { initialEntries: ['/app/convert'] }
    )

    try {
      await vi.waitFor(() => expect(router.state.initialized).toBe(true))
      const coordinate = '47.738806° N, 9.185501° E'
      await router.navigate({
        search: new URLSearchParams({ q: coordinate }).toString()
      })

      expect(new URLSearchParams(router.state.location.search).get('q')).toBe(
        coordinate
      )
      expect(loader).toHaveBeenCalledTimes(1)

      await router.navigate(-1)
      expect(router.state.location.search).toBe('')
      expect(loader).toHaveBeenCalledTimes(1)

      await router.revalidate()
      expect(loader).toHaveBeenCalledTimes(2)
    } finally {
      router.dispose()
    }
  })
})
