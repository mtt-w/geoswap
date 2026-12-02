import { createCloudflareContext } from '@/lib/cloudflare.server'
import Papa from 'papaparse'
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

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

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
  action({ request, url: new URL(request.url), context, params: {} } as never)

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

  it.each(['csv', 'geojson'])(
    'applies all error-row modes to %s downloads',
    async (output) => {
      const input =
        'name,location\nFixed,POINT(31.1342 29.9792)\nAmbiguous,29.97 31.13\nInvalid,200 100\nText,not-a-coordinate\n'

      for (const [errorRows, count, errorCount] of [
        [undefined, 8, 5],
        ['all', 8, 5],
        ['failed-inputs', 7, 4],
        ['none', 3, 0]
      ] as const) {
        isAuthEnabled.mockResolvedValueOnce(true)
        getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

        const response = await run(
          uploadRequest(input, output, { order: 'both', errorRows })
        )
        expect(response.status).toBe(200)

        const records =
          output === 'csv'
            ? Papa.parse<Record<string, string>>(await response.text(), {
                header: true,
                skipEmptyLines: true
              }).data
            : (
                (await response.json()) as {
                  features: { properties: Record<string, unknown> }[]
                }
              ).features.map((feature) => feature.properties)

        // The CSV applies the error-row mode; GeoJSON holds only points.
        expect(records).toHaveLength(output === 'csv' ? count : 3)
        expect(records.filter((row) => row.status === 'error')).toHaveLength(
          output === 'csv' ? errorCount : 0
        )
        expect(records.filter((row) => row.status === 'ok')).toHaveLength(3)
        if (output === 'csv' && errorRows === 'failed-inputs') {
          expect(records.filter((row) => row.name === 'Fixed')).toHaveLength(1)
          expect(records.filter((row) => row.name === 'Invalid')).toHaveLength(
            2
          )
          expect(records.filter((row) => row.name === 'Text')).toHaveLength(2)
        }
      }
    }
  )

  it.each(['csv', 'geojson'])(
    'returns a valid empty %s download when every error is omitted',
    async (output) => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

      const response = await run(
        uploadRequest('name,location\nBad,not-a-coordinate\n', output, {
          errorRows: 'none'
        })
      )

      expect(response.status).toBe(200)
      if (output === 'geojson') {
        await expect(response.json()).resolves.toEqual({
          type: 'FeatureCollection',
          features: []
        })
      } else {
        const parsed = Papa.parse(await response.text(), {
          header: true,
          skipEmptyLines: true
        })
        expect(parsed.meta.fields).toContain('status')
        expect(parsed.data).toEqual([])
      }
    }
  )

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

  it.each([undefined, '1'])(
    'rejects oversized extra fields with Content-Length %s',
    async (contentLength) => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

      const original = uploadRequest('name,location\nGiza,29.97 31.13\n')
      const form = await original.formData()
      form.set('extra', 'x'.repeat(MAX_REQUEST_BYTES))
      const request = new Request(original.url, { method: 'POST', body: form })
      if (contentLength) request.headers.set('Content-Length', contentLength)
      else expect(request.headers.has('Content-Length')).toBe(false)

      const response = await run(request)

      expect(response.status).toBe(413)
      expect(response.headers.has('Content-Disposition')).toBe(false)
      await expect(response.json()).resolves.toMatchObject({
        error: { code: 'file_too_large' }
      })
    }
  )

  it.each([false, true])(
    'stops reading an oversized stream even if cancellation fails: %s',
    async (cancelFails) => {
      isAuthEnabled.mockResolvedValueOnce(true)
      getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

      let reads = 0
      const cancel = vi.fn(() =>
        cancelFails ? Promise.reject(new Error('cancel failed')) : undefined
      )
      const body = new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            reads += 1
            if (reads === 1)
              controller.enqueue(new Uint8Array(MAX_REQUEST_BYTES))
            else if (reads === 2) controller.enqueue(new Uint8Array(1))
            else controller.close()
          },
          cancel
        },
        { highWaterMark: 0 }
      )
      const init: RequestInit & { duplex: 'half' } = {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/form-data; boundary=test' },
        body,
        duplex: 'half'
      }
      const request = new Request(
        'https://geoswap.io/api/convert/bulk?output=csv',
        init
      )

      const response = await run(request)

      expect(response.status).toBe(413)
      await expect(response.json()).resolves.toMatchObject({
        error: { code: 'file_too_large' }
      })
      expect(reads).toBe(2)
      expect(cancel).toHaveBeenCalledOnce()
      expect(request.body?.locked).toBe(false)
    }
  )

  it('accepts a multipart body exactly at the request limit without Content-Length', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

    const original = uploadRequest('name,location\nGiza,29.97 31.13\n')
    const form = await original.formData()
    form.set('extra', '')
    const emptyExtra = new Request(original.url, { method: 'POST', body: form })
    const overhead = (await emptyExtra.arrayBuffer()).byteLength
    form.set('extra', 'x'.repeat(MAX_REQUEST_BYTES - overhead))
    const padded = new Request(original.url, { method: 'POST', body: form })
    const bytes = await padded.arrayBuffer()
    expect(bytes.byteLength).toBe(MAX_REQUEST_BYTES)
    const request = new Request(original.url, {
      method: 'POST',
      headers: padded.headers,
      body: bytes
    })
    expect(request.headers.has('Content-Length')).toBe(false)

    const response = await run(request)

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('Giza')
  })

  it('accepts a file exactly at 10MB with its multipart overhead', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

    const prefix = 'name,location,notes\nGiza,29.97 31.13,'
    const input = prefix + 'x'.repeat(MAX_BYTES - prefix.length)
    const response = await run(uploadRequest(input))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Disposition')).toContain('attachment')
  })

  it('accepts multipart and Unicode characters split across tiny stream chunks', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

    const original = uploadRequest('name,location\nSão Paulo,-23.55 -46.63\n')
    const bytes = new Uint8Array(await original.arrayBuffer())
    let offset = -1
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (offset === -1) {
          controller.enqueue(new Uint8Array(0))
          offset = 0
        } else if (offset < bytes.length) {
          controller.enqueue(bytes.subarray(offset, offset + 1))
          offset += 1
        } else controller.close()
      }
    })
    const init: RequestInit & { duplex: 'half' } = {
      method: 'POST',
      headers: original.headers,
      body,
      duplex: 'half'
    }

    const response = await run(new Request(original.url, init))

    expect(response.status).toBe(200)
    expect(await response.text()).toContain('São Paulo')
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

  it('reports a failed account check as a JSON 503, not an auth failure', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockRejectedValueOnce(new TypeError('db down'))
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementationOnce(() => undefined)

    // requireTier only throws Responses for 401/403; anything else is a server
    // fault and must not be reported as an auth failure, but it must stay in
    // the JSON + CORS error contract for cross-origin callers.
    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(503)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'account_check_failed' }
    })
    expect(consoleError).toHaveBeenCalled()
  })

  it('rejects a non-multipart body as 422 invalid_request', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      new Request('https://geoswap.io/api/convert/bulk?output=csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: 'nope' })
      })
    )

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'invalid_request' }
    })
  })

  it('converts a TXT list with one coordinate per line', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })
    const form = new FormData()
    form.set(
      'file',
      new File(['51.5074, -0.1278\n48.8566, 2.3522\n'], 'coords.txt')
    )
    form.set(
      'options',
      JSON.stringify({
        fileType: 'txt',
        order: 'yx',
        formats: ['DD_YX'],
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
    const rows = Papa.parse<Record<string, string>>(
      (await response.text()).trim(),
      { header: true }
    ).data

    expect(response.status).toBe(200)
    expect(rows.map((row) => [row.coordinate, row.status])).toEqual([
      ['51.5074, -0.1278', 'ok'],
      ['48.8566, 2.3522', 'ok']
    ])
  })

  it('keeps altitude in GeoJSON output geometry', async () => {
    isAuthEnabled.mockResolvedValueOnce(true)
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })
    const form = new FormData()
    form.set(
      'file',
      new File(
        [
          JSON.stringify({
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [-79.98, 40.44, 250] },
                properties: {}
              }
            ]
          })
        ],
        'points.geojson'
      )
    )
    form.set(
      'options',
      JSON.stringify({
        fileType: 'geojson',
        order: 'yx',
        formats: ['DD_YX'],
        precision: 'medium',
        padDecimals: false
      })
    )

    const response = await run(
      new Request('https://geoswap.io/api/convert/bulk?output=geojson', {
        method: 'POST',
        body: form
      })
    )

    await expect(response.json()).resolves.toMatchObject({
      features: [{ geometry: { coordinates: [-79.98, 40.44, 250] } }]
    })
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

  it.each(['csv', 'geojson'])(
    'rejects malformed CSV before creating a %s download in every error-row mode',
    async (output) => {
      for (const errorRows of ['all', 'failed-inputs', 'none']) {
        isAuthEnabled.mockResolvedValueOnce(true)
        getSession.mockResolvedValueOnce({ user: { tier: 'pro' } })

        const response = await run(
          uploadRequest(
            'name,location\nGiza,29.9792 31.1342,discarded value\n',
            output,
            { errorRows }
          )
        )

        expect(response.status).toBe(422)
        expect(response.headers.get('Content-Disposition')).toBeNull()
        await expect(response.json()).resolves.toMatchObject({
          error: {
            code: 'invalid_csv',
            message:
              'CSV data row 1: Too many fields: expected 2 fields but parsed 3',
            row: 1
          }
        })
      }
    }
  )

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
