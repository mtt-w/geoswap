import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it } from 'vitest'

import { loader, meta } from './publicConvert'

const context = createCloudflareContext({} as Env, {} as ExecutionContext)

const runLoader = (headers: Record<string, string> = {}) =>
  loader({
    request: new Request('https://geoswap.io/convert', { headers }),
    context,
    params: {}
  } as never)

describe('/convert', () => {
  it('is a public page', async () => {
    const { default: config } = await import('../routes')

    expect(config.find((route) => route.path === '/convert')?.file).toBe(
      'views/publicConvert.tsx'
    )
  })

  it('offers the visitor’s own browser store', async () => {
    await expect(
      runLoader({
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'
      })
    ).resolves.toMatchObject({ preferredStore: 'firefox' })
  })

  it('has its own title, description and canonical URL', () => {
    const tags = meta({} as never)

    expect(tags).toEqual(
      expect.arrayContaining([
        { title: 'Coordinate converter | GeoSwap' },
        { name: 'description', content: expect.any(String) },
        {
          tagName: 'link',
          rel: 'canonical',
          href: 'https://geoswap.io/convert'
        }
      ])
    )
  })
})
