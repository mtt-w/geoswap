import { describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const requireTier = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/entitlements.server', () => ({
  requireTier: (request: Request, env: Env, tier: string) =>
    requireTier(request, env, tier)
}))

const { loader } = await import('./bulk')

const request = new Request('https://geoswap.io/bulk')
const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }
const runLoader = () => loader({ request, context, params: {} } as never)

describe('/bulk loader', () => {
  it('stays hidden while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    await expect(runLoader()).rejects.toMatchObject({ status: 404 })
    expect(requireTier).not.toHaveBeenCalled()
  })

  it('redirects an anonymous user to login', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    requireTier.mockRejectedValueOnce(
      Response.json(
        { error: { code: 'unauthenticated', message: 'Sign in to continue.' } },
        { status: 401 }
      )
    )

    const response = (await runLoader().catch(
      (error) => error as Response
    )) as Response

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe('/login')
  })

  it('preserves the Pro-required response for the route error boundary', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    requireTier.mockRejectedValueOnce(
      Response.json(
        {
          error: {
            code: 'tier_required',
            message: 'This feature requires the pro plan.'
          }
        },
        { status: 403 }
      )
    )

    await expect(runLoader()).rejects.toMatchObject({ status: 403 })
  })

  it('returns labeled conversion formats to an entitled user', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    requireTier.mockResolvedValueOnce({
      id: '1',
      email: 'pro@example.com',
      name: 'Pro',
      tier: 'pro'
    })

    const result = await runLoader()

    expect(result.formatOptions).toHaveLength(16)
    expect(result.formatOptions).toContainEqual({
      label: 'Decimal Degrees',
      value: 'DD'
    })
  })
})
