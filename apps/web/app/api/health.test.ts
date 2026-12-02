import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it, vi } from 'vitest'

const execute = vi.fn()

vi.mock('@/lib/db.server', () => ({
  createDb: () => ({ execute })
}))

const { loader } = await import('./health')

const check = (path: string) => {
  const request = new Request(`https://geoswap.io${path}`)
  return loader({
    request,
    url: new URL(request.url),
    context: createCloudflareContext({} as Env, {} as ExecutionContext),
    params: {}
  } as never)
}

describe('/api/health', () => {
  it('answers without touching the database by default', async () => {
    const response = await check('/api/health')

    expect(await response.json()).toEqual({
      ok: true,
      runtime: 'cloudflare-workers'
    })
    expect(execute).not.toHaveBeenCalled()
  })

  it('checks the database when asked', async () => {
    execute.mockResolvedValueOnce([])

    const response = await check('/api/health?db=1')

    expect(await response.json()).toMatchObject({ ok: true, db: 'ok' })
  })

  it('reports an unreachable database as 503', async () => {
    execute.mockRejectedValueOnce(new Error('connection refused'))

    const response = await check('/api/health?db=1')

    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({
      ok: false,
      db: 'connection refused'
    })
  })
})
