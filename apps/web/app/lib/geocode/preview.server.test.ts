import { describe, expect, it, vi } from 'vitest'

import {
  homepagePreviewToken,
  isHomepageFetch,
  issuePreviewToken,
  previewClientIp,
  previewEnvironmentFor,
  verifyPreviewToken
} from './preview.server'

const secret = 'a'.repeat(32)
const now = new Date('2026-12-01T12:00:00Z')
const later = (seconds: number) => new Date(now.getTime() + seconds * 1000)

describe('previewEnvironmentFor', () => {
  it.each([
    ['https://geoswap.io/', 'production'],
    ['https://abc123-geoswap-web.mttwllms.workers.dev/', 'preview'],
    ['http://localhost:5174/', 'local'],
    ['http://127.0.0.1:5174/', 'local'],
    ['https://www.geoswap.io/', null],
    ['https://geoswap-web.mttwllms.workers.dev/', null],
    ['https://geoswap.io.example.com/', null],
    ['https://example.com/', null]
  ])('%s is %s', (url, environment) => {
    expect(previewEnvironmentFor(new URL(url))).toBe(environment)
  })
})

describe('previewClientIp', () => {
  const request = (headers: Record<string, string> = {}) =>
    new Request('https://geoswap.io/', { headers })

  it('reads CF-Connecting-IP', () => {
    expect(
      previewClientIp(
        request({ 'cf-connecting-ip': '192.0.2.1' }),
        'production'
      )
    ).toBe('192.0.2.1')
  })

  it('has no IP outside local development without the header', () => {
    expect(previewClientIp(request(), 'production')).toBeNull()
    expect(previewClientIp(request(), 'preview')).toBeNull()
    expect(previewClientIp(request(), 'local')).toBe('local')
  })
})

describe('isHomepageFetch', () => {
  const fetchFrom = (headers: Record<string, string>) =>
    new Request('https://geoswap.io/api/reverse-geocode/preview?lat=1&lon=2', {
      headers
    })

  it.each(['https://geoswap.io/', 'https://geoswap.io/convert'])(
    'accepts a same-origin fetch from %s',
    (referer) => {
      expect(
        isHomepageFetch(fetchFrom({ 'sec-fetch-site': 'same-origin', referer }))
      ).toBe(true)
    }
  )

  it.each([
    [
      'another site',
      { 'sec-fetch-site': 'cross-site', referer: 'https://geoswap.io/' }
    ],
    ['no fetch metadata', { referer: 'https://geoswap.io/' }],
    ['no referer', { 'sec-fetch-site': 'same-origin' }],
    [
      'the signed-in app',
      {
        'sec-fetch-site': 'same-origin',
        referer: 'https://geoswap.io/app/convert'
      }
    ],
    [
      'another origin',
      { 'sec-fetch-site': 'same-origin', referer: 'https://example.com/' }
    ],
    ['a bad referer', { 'sec-fetch-site': 'same-origin', referer: 'not a url' }]
  ])('rejects %s', (_case, headers) => {
    expect(isHomepageFetch(fetchFrom(headers))).toBe(false)
  })
})

describe('preview tokens', () => {
  const host = 'geoswap.io'
  const ip = '192.0.2.1'

  it('verifies a token for the same host and IP within the hour', async () => {
    const token = await issuePreviewToken(secret, host, ip, now)

    expect(token).toMatch(/^\d+\.[A-Za-z0-9_-]+$/)
    await expect(
      verifyPreviewToken(secret, token, host, ip, later(59 * 60))
    ).resolves.toBe(true)
  })

  it('does not put the IP in the token', async () => {
    expect(await issuePreviewToken(secret, host, ip, now)).not.toContain(ip)
  })

  it.each<[string, { at?: Date; host?: string; ip?: string; secret?: string }]>(
    [
      ['expired', { at: later(60 * 60 + 1) }],
      ['another host', { host: 'abc-geoswap-web.mttwllms.workers.dev' }],
      ['another IP', { ip: '192.0.2.2' }],
      ['another secret', { secret: 'b'.repeat(32) }]
    ]
  )('rejects a token used %s', async (_case, change) => {
    const token = await issuePreviewToken(secret, host, ip, now)

    await expect(
      verifyPreviewToken(
        change.secret ?? secret,
        token,
        change.host ?? host,
        change.ip ?? ip,
        change.at ?? now
      )
    ).resolves.toBe(false)
  })

  it('rejects a token whose expiry was changed', async () => {
    const token = await issuePreviewToken(secret, host, ip, now)
    const [expires, signature] = token.split('.')

    await expect(
      verifyPreviewToken(
        secret,
        `${Number(expires) + 60}.${signature}`,
        host,
        ip,
        now
      )
    ).resolves.toBe(false)
  })

  it('rejects a token that claims to last longer than an hour', async () => {
    const token = await issuePreviewToken(secret, host, ip, later(60 * 60))

    await expect(
      verifyPreviewToken(secret, token, host, ip, now)
    ).resolves.toBe(false)
  })

  it.each(['', 'abc', '123', '123.', '.abc', '123.a+b', '123.abc.def'])(
    'rejects the malformed token %j',
    async (token) => {
      await expect(
        verifyPreviewToken(secret, token, host, ip, now)
      ).resolves.toBe(false)
    }
  )
})

describe('homepagePreviewToken', () => {
  const flags = (on: boolean) =>
    ({ getBooleanValue: vi.fn().mockResolvedValue(on) }) as unknown as Flagship
  const homepage = (url = 'https://geoswap.io/') =>
    new Request(url, { headers: { 'cf-connecting-ip': '192.0.2.1' } })

  it('issues a token on an allowed host with the flag on', async () => {
    const FLAGS = flags(true)
    const token = await homepagePreviewToken(
      { FLAGS, BETTER_AUTH_SECRET: secret } as Env,
      homepage(),
      now
    )

    expect(token).not.toBeNull()
    await expect(
      verifyPreviewToken(secret, token!, 'geoswap.io', '192.0.2.1', now)
    ).resolves.toBe(true)
    expect(FLAGS.getBooleanValue).toHaveBeenCalledWith(
      'web-location-preview',
      false,
      { environment: 'production' }
    )
  })

  it('issues nothing with the flag off', async () => {
    await expect(
      homepagePreviewToken(
        { FLAGS: flags(false), BETTER_AUTH_SECRET: secret } as Env,
        homepage(),
        now
      )
    ).resolves.toBeNull()
  })

  it('issues nothing on another host, without asking the flag', async () => {
    const FLAGS = flags(true)

    await expect(
      homepagePreviewToken(
        { FLAGS, BETTER_AUTH_SECRET: secret } as Env,
        homepage('https://geoswap-web.mttwllms.workers.dev/'),
        now
      )
    ).resolves.toBeNull()
    expect(FLAGS.getBooleanValue).not.toHaveBeenCalled()
  })

  it('issues nothing without a secret', async () => {
    await expect(
      homepagePreviewToken({ FLAGS: flags(true) } as Env, homepage(), now)
    ).resolves.toBeNull()
  })
})
