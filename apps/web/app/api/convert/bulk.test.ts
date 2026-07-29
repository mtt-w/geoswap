import { describe, expect, it, vi } from 'vitest'

const getSession = vi.fn()

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const { action, MAX_BYTES, ROW_CAP } = await import('./bulk')

const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }

const uploadRequest = (body: string, output = 'csv') => {
  const form = new FormData()
  form.set('file', new File([body], 'coords.csv', { type: 'text/csv' }))
  form.set(
    'options',
    JSON.stringify({
      fileType: 'csv',
      coordinateColumn: 'location',
      order: 'yx',
      formats: ['DD']
    })
  )

  return new Request(`https://geoswap.io/api/convert/bulk?output=${output}`, {
    method: 'POST',
    body: form
  })
}

const run = (request: Request) =>
  action({ request, context, params: {} } as never)

describe('POST /api/convert/bulk', () => {
  it('rejects an anonymous request with 401', async () => {
    getSession.mockResolvedValueOnce(null)

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'unauthenticated' }
    })
  })

  it('rejects a free-tier user with 403 and names the required tier', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'free' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'tier_required', required: 'pro', current: 'free' }
    })
  })

  it('returns a CSV attachment for a pro user', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('text/csv')
    expect(response.headers.get('Content-Disposition')).toContain('attachment')
    expect(await response.text()).toContain('interpretation')
  })

  it('lets a team user through the pro gate', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'team' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(200)
  })

  it('rejects a file over the row cap with the counts in the body', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const rows = Array.from(
      { length: ROW_CAP + 1 },
      () => 'Giza,29.97 31.13'
    ).join('\n')
    const response = await run(uploadRequest(`name,location\n${rows}\n`))

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'row_cap_exceeded', cap: ROW_CAP, rows: ROW_CAP + 1 }
    })
  })

  it('rejects an oversized file before parsing it', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest(`name,location\n${'x'.repeat(MAX_BYTES + 1)}\n`)
    )

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'file_too_large' }
    })
  })

  it('rejects an oversized Content-Length before the body is ever parsed', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    // Not valid multipart at all — if the handler ever reached
    // request.formData(), this would throw and surface as a 500
    // (conversion_failed), not a 413. Getting 413 file_too_large back
    // proves the Content-Length header check rejected it first.
    const request = new Request('https://geoswap.io/api/convert/bulk', {
      method: 'POST',
      headers: { 'Content-Length': String(MAX_BYTES + 1) },
      body: 'not multipart form data'
    })

    const response = await run(request)

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'file_too_large' }
    })
  })

  it('returns GeoJSON when output=geojson', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n', 'geojson')
    )

    expect(response.headers.get('Content-Type')).toContain(
      'application/geo+json'
    )
    await expect(response.json()).resolves.toMatchObject({
      type: 'FeatureCollection'
    })
  })

  it('does not misreport a genuine requireTier bug as an auth failure', async () => {
    getSession.mockRejectedValueOnce(new TypeError('db down'))

    // requireTier only catches Response throws (401/403); anything else is a
    // real bug and must propagate rather than being reported as an auth
    // failure.
    await expect(
      run(uploadRequest('name,location\nGiza,29.97 31.13\n'))
    ).rejects.toThrow(TypeError)
  })

  it('surfaces a missing coordinate column as 422', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(uploadRequest('name,place\nGiza,Egypt\n'))

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'column_not_found' }
    })
  })
})
