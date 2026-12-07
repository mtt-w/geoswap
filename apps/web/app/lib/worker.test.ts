import { cloudflareContext } from '@/lib/cloudflare.server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { handleRequest } = vi.hoisted(() => ({ handleRequest: vi.fn() }))

vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  createRequestHandler: () => handleRequest
}))

const { default: worker } = await import('../../workers/app')

// Node creates these fixtures; the Worker receives incoming Cloudflare Requests.
const incomingRequest = (url: string, init?: RequestInit) =>
  new Request(url, init) as Parameters<typeof worker.fetch>[0]

beforeEach(() => {
  handleRequest.mockReset().mockResolvedValue(new Response('ok'))
})

describe('Worker request context', () => {
  it('provides isolated Cloudflare bindings for concurrent requests', async () => {
    const firstEnv = { BETTER_AUTH_URL: 'https://first.example' } as Env
    const secondEnv = { BETTER_AUTH_URL: 'https://second.example' } as Env
    const firstCtx = { waitUntil: vi.fn() } as unknown as ExecutionContext
    const secondCtx = { waitUntil: vi.fn() } as unknown as ExecutionContext
    const first = incomingRequest('https://first.example/')
    const second = incomingRequest(
      'https://second.example/convert.data?q=30,31'
    )

    await Promise.all([
      worker.fetch(first, firstEnv, firstCtx),
      worker.fetch(second, secondEnv, secondCtx)
    ])

    expect(handleRequest).toHaveBeenCalledTimes(2)
    const firstContext = handleRequest.mock.calls[0][1]
    const secondContext = handleRequest.mock.calls[1][1]
    expect(firstContext).not.toBe(secondContext)
    expect(firstContext.get(cloudflareContext)).toEqual({
      env: firstEnv,
      ctx: firstCtx
    })
    expect(secondContext.get(cloudflareContext)).toEqual({
      env: secondEnv,
      ctx: secondCtx
    })
    expect(handleRequest.mock.calls[1][0]).toBe(second)
  })

  it.each(['/api/convert/bulk', '/api/reverse-geocode'])(
    'keeps extension preflight requests to %s outside the router',
    async (path) => {
      const response = await worker.fetch(
        incomingRequest(`https://geoswap.io${path}`, { method: 'OPTIONS' }),
        {} as Env,
        {} as ExecutionContext
      )

      expect(response.status).toBe(204)
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      expect(handleRequest).not.toHaveBeenCalled()
    }
  )
})

describe('Old app paths', () => {
  const fetchPath = (path: string) =>
    worker.fetch(
      incomingRequest(`https://geoswap.io${path}`),
      {} as Env,
      {} as ExecutionContext
    )

  it.each([
    ['/bulk', '/app/bulk'],
    ['/history', '/app/history'],
    ['/account', '/app/account'],
    ['/account?error=access_denied', '/app/account?error=access_denied'],
    ['/preferences', '/app/preferences']
  ])('redirects %s to %s for good', async (path, location) => {
    const response = await fetchPath(path)

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe(location)
    expect(handleRequest).not.toHaveBeenCalled()
  })

  // /convert is the public converter now, not an old app path.
  it.each(['/convert', '/app/account', '/account/settings'])(
    'leaves %s to the router',
    async (path) => {
      await fetchPath(path)

      expect(handleRequest).toHaveBeenCalledOnce()
    }
  )
})
