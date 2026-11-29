import { describe, expect, it, vi } from 'vitest'

const isAuthEnabled = vi.fn()
const getSession = vi.fn()

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const { loader } = await import('./bulk')

const request = new Request('https://geoswap.io/bulk')
const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }
const runLoader = () => loader({ request, context, params: {} } as never)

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
})
