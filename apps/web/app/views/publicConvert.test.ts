import { createCloudflareContext } from '@/lib/cloudflare.server'
import { describe, expect, it } from 'vitest'

import {
  loader,
  meta,
  nextConvertSearchParams,
  shouldRevalidate
} from './publicConvert'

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

describe('nextConvertSearchParams', () => {
  it('adds ?q= when missing and updates it while preserving other params', () => {
    const added = nextConvertSearchParams(
      new URLSearchParams(),
      ' 31.1342, 29.9794 '
    )
    expect(added?.toString()).toBe('q=31.1342%2C+29.9794')

    const updated = nextConvertSearchParams(
      new URLSearchParams('q=31.1342%2C+29.9794&source=share'),
      '40.446, -79.982'
    )
    expect(updated?.get('q')).toBe('40.446, -79.982')
    expect(updated?.get('source')).toBe('share')
  })

  it('returns null when the trimmed coordinate already matches ?q=', () => {
    expect(
      nextConvertSearchParams(
        new URLSearchParams('q=31.1342%2C+29.9794'),
        '  31.1342, 29.9794 '
      )
    ).toBeNull()
  })

  it('deletes q when empty or whitespace-only', () => {
    const cleared = nextConvertSearchParams(
      new URLSearchParams('q=31.1342%2C+29.9794&source=share'),
      '   '
    )
    expect(cleared?.has('q')).toBe(false)
    expect(cleared?.get('source')).toBe('share')
  })
})

describe('shouldRevalidate', () => {
  it('skips revalidation when only ?q= changes on /convert', () => {
    expect(
      shouldRevalidate({
        currentUrl: new URL('https://geoswap.io/convert'),
        nextUrl: new URL('https://geoswap.io/convert?q=40.446%2C+-79.982'),
        formMethod: undefined,
        defaultShouldRevalidate: true
      } as never)
    ).toBe(false)
  })

  it('defers to defaultShouldRevalidate for form submissions or path changes', () => {
    expect(
      shouldRevalidate({
        currentUrl: new URL('https://geoswap.io/convert'),
        nextUrl: new URL('https://geoswap.io/convert?q=40.446%2C+-79.982'),
        formMethod: 'POST',
        defaultShouldRevalidate: true
      } as never)
    ).toBe(true)

    expect(
      shouldRevalidate({
        currentUrl: new URL('https://geoswap.io/convert'),
        nextUrl: new URL('https://geoswap.io/bulk'),
        formMethod: undefined,
        defaultShouldRevalidate: true
      } as never)
    ).toBe(true)
  })
})
