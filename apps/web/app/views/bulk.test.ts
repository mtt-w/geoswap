import {
  cloudflareContext,
  createCloudflareContext
} from '@/lib/cloudflare.server'
import {
  normalizeCoordinatePreferences,
  type CoordinatePreferences
} from '@geoswap/core'
import { describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()
const getCoordinatePreferences = vi.fn<
  (env: Env, userId: string) => Promise<CoordinatePreferences>
>(async () => normalizeCoordinatePreferences(null))

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

vi.mock('@/lib/preferences.server', () => ({
  getCoordinatePreferences: (env: Env, userId: string) =>
    getCoordinatePreferences(env, userId)
}))

const { loader } = await import('./bulk')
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

const runLoader = () =>
  runAppRoute(loader, new Request('https://geoswap.io/bulk'))

const signInAs = (tier: string) => {
  isAuthEnabled.mockResolvedValueOnce(true)
  getSession.mockResolvedValueOnce({
    user: { id: '1', email: `${tier}@example.com`, name: 'Tester', tier }
  })
}

describe('/bulk loader', () => {
  it('stays hidden while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(runLoader()).rejects.toMatchObject({ status: 404 })
    expect(getSession).not.toHaveBeenCalled()
  })

  it('redirects an anonymous user to login', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce(null)

    const response = (await runLoader().catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/login')
  })

  it('shows a free user the Pro feature-access page without conversion formats', async () => {
    signInAs('free')

    const result = await runLoader()

    expect(result).toEqual({
      user: {
        email: 'free@example.com',
        name: 'Tester',
        tier: 'free',
        sidebar: 'expanded',
        extensionStore: 'chrome'
      },
      access: 'upgrade'
    })
  })

  it('treats an unknown tier as free', async () => {
    signInAs('enterprise')

    await expect(runLoader()).resolves.toMatchObject({ access: 'upgrade' })
  })

  it.each(['pro', 'team'])(
    'returns labeled conversion formats to a %s user',
    async (tier) => {
      signInAs(tier)

      const result = await runLoader()

      expect(result.access).toBe('granted')
      if (result.access !== 'granted') return
      expect(result.user.tier).toBe(tier)
      expect(result.formatOptions).toHaveLength(16)
      expect(result.formatOptions).toContainEqual({
        label: 'Decimal Degrees',
        value: 'DD'
      })
    }
  )

  it('starts the form from the user’s precision preferences', async () => {
    signInAs('pro')
    getCoordinatePreferences.mockResolvedValueOnce(
      normalizeCoordinatePreferences({
        precisionMode: 'advanced',
        basicPrecision: 'high',
        padDecimals: true
      })
    )

    const result = await runLoader()

    expect(getCoordinatePreferences).toHaveBeenLastCalledWith(
      context.get(cloudflareContext).env,
      '1'
    )
    expect(result).toMatchObject({
      access: 'granted',
      defaults: { precision: 'high', padDecimals: true }
    })
  })

  it('does not read preferences for a free user', async () => {
    getCoordinatePreferences.mockClear()
    signInAs('free')

    await runLoader()

    expect(getCoordinatePreferences).not.toHaveBeenCalled()
  })
})
