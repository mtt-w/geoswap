import { describe, expect, it, vi } from 'vitest'

const getSession = vi.fn()
const isAuthEnabled = vi.fn()

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

vi.mock('@/lib/featureFlags.server', () => ({
  isAuthEnabled: (env: Env, request: Request) => isAuthEnabled(env, request)
}))

const { action, MAX_BYTES, MAX_REQUEST_BYTES, ROW_CAP, safeDownloadStem } =
  await import('./bulk')

const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }

const uploadRequest = (
  body: string,
  output = 'csv',
  options: Record<string, unknown> = {}
) => {
  const form = new FormData()
  form.set('file', new File([body], 'coords.csv', { type: 'text/csv' }))
  form.set(
    'options',
    JSON.stringify({
      fileType: 'csv',
      csvMapping: { type: 'single', coordinateColumn: 'location' },
      order: 'yx',
      formats: ['DD_YX', 'DD_XY'],
      precision: 'medium',
      padDecimals: false,
      ...options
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
  it('returns 404 while web auth is disabled', async () => {
    isAuthEnabled.mockResolvedValueOnce(false)

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(404)
    expect(getSession).not.toHaveBeenCalled()
  })

  it('rejects an anonymous request with 401', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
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
    isAuthEnabled.mockResolvedValueOnce(true)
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
    isAuthEnabled.mockResolvedValueOnce(true)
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

  it('applies requested precision and decimal padding', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n', 'csv', {
        formats: ['DD_YX'],
        precision: 'low',
        padDecimals: true
      })
    )
    const body = await response.text()

    expect(response.status).toBe(200)
    expect(body).toContain('Giza,29.97 31.13,29.970,31.130')
    expect(body).toContain('"29.970, 31.130"')
  })

  it('lets a team user through the pro gate', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'team' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(200)
  })

  it('rejects a file over the row cap with the counts in the body', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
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
    isAuthEnabled.mockResolvedValueOnce(true)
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
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    // Not valid multipart at all — if the handler ever reached
    // request.formData(), this would throw and surface as a 500
    // (conversion_failed), not a 413. Getting 413 file_too_large back
    // proves the Content-Length header check rejected it first.
    const request = new Request('https://geoswap.io/api/convert/bulk', {
      method: 'POST',
      headers: { 'Content-Length': String(MAX_REQUEST_BYTES + 1) },
      body: 'not multipart form data'
    })

    const response = await run(request)

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'file_too_large' }
    })
  })

  it('returns GeoJSON when output=geojson', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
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
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockRejectedValueOnce(new TypeError('db down'))

    // requireTier only catches Response throws (401/403); anything else is a
    // real bug and must propagate rather than being reported as an auth
    // failure.
    await expect(
      run(uploadRequest('name,location\nGiza,29.97 31.13\n'))
    ).rejects.toThrow(TypeError)
  })

  it('surfaces a missing coordinate column as 422', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(uploadRequest('name,place\nGiza,Egypt\n'))

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'column_not_found' }
    })
  })

  it('rejects malformed and unsupported conversion options', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })
    const form = new FormData()
    form.set(
      'file',
      new File(['name,location\nGiza,29.97 31.13\n'], 'coords.csv')
    )
    form.set(
      'options',
      JSON.stringify({
        fileType: 'csv',
        csvMapping: { type: 'single', coordinateColumn: 'location' },
        order: 'sideways',
        formats: ['DD_YX', 'DD_XY'],
        precision: 'medium',
        padDecimals: false
      })
    )

    const response = await run(
      new Request('https://geoswap.io/api/convert/bulk?output=csv', {
        method: 'POST',
        body: form
      })
    )

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_request' }
    })
  })

  it('rejects an unsupported output query', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n', 'kml')
    )

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_request' }
    })
  })

  it('converts separate latitude, longitude, and altitude columns', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })
    const form = new FormData()
    form.set(
      'file',
      new File(
        ['name,latitude,longitude,altitude\nGiza,29.9792,31.1342,125.5\n'],
        'coords.csv'
      )
    )
    form.set(
      'options',
      JSON.stringify({
        fileType: 'csv',
        csvMapping: {
          type: 'separate',
          latitudeColumn: 'latitude',
          longitudeColumn: 'longitude',
          altitudeColumn: 'altitude'
        },
        order: 'yx',
        formats: ['DD_YX', 'DD_XY'],
        precision: 'medium',
        padDecimals: false
      })
    )

    const response = await run(
      new Request('https://geoswap.io/api/convert/bulk?output=csv', {
        method: 'POST',
        body: form
      })
    )
    const body = await response.text()

    expect(response.status).toBe(200)
    expect(body).toContain('latitude_1,longitude_1')
    expect(body.split('\n')[0]).toContain('"DD - Latitude, Longitude"')
    expect(body.split('\n')[0]).toContain('"DD - Longitude, Latitude"')
    expect(body).toContain('"29.9792, 31.1342, 125.5"')
    expect(body).toContain('"31.1342, 29.9792, 125.5"')
    expect(body).toContain(',n/a,ok,')
  })

  it('sanitizes untrusted filenames for Content-Disposition', async () => {
    expect(safeDownloadStem('../my "coordinates"')).toBe('my-coordinates')
    expect(safeDownloadStem('日本.geojson')).toBe('coordinates')
  })
})
