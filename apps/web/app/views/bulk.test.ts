import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it } from 'vitest'

import { loader, meta } from './bulk'

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runPublicLoader = (headers: Record<string, string> = {}) =>
  loader({
    request: new Request('https://geoswap.io/bulk', { headers }),
    context,
    params: {}
  } as never)

describe('/bulk', () => {
  it('is a public page', async () => {
    const { default: config } = await import('../routes')

    expect(config.find((route) => route.path === '/bulk')?.file).toBe(
      'views/bulk.tsx'
    )
    expect(
      config.find((route) => route.path === '/api/convert/bulk')
    ).toBeUndefined()
  })

  it('loads all 16 conversion formats', async () => {
    const result = await runPublicLoader()

    expect(result.formatOptions).toHaveLength(16)
    expect(result.formatOptions).toContainEqual({
      label: 'Decimal Degrees',
      value: 'DD'
    })
  })

  it('offers the visitor’s own browser store', async () => {
    await expect(
      runPublicLoader({
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'
      })
    ).resolves.toMatchObject({ preferredStore: 'firefox' })
  })

  it('has its own title, description and canonical URL', () => {
    const tags = meta({} as never)

    expect(tags).toEqual(
      expect.arrayContaining([
        { title: 'Bulk conversion | GeoSwap' },
        { name: 'description', content: expect.any(String) },
        {
          tagName: 'link',
          rel: 'canonical',
          href: 'https://geoswap.io/bulk'
        }
      ])
    )
  })
})
