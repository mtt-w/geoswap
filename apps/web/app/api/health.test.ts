import { describe, expect, it } from 'vitest'

import { loader } from './health'

describe('/api/health', () => {
  it('reports healthy Cloudflare Workers status', async () => {
    const response = loader()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      ok: true,
      runtime: 'cloudflare-workers'
    })
  })
})
