import { describe, expect, it, vi } from 'vitest'

import {
  createAuth,
  emailLinkOrigin,
  shouldRateLimit,
  shouldUseOAuthProxy
} from './auth.server'

const configuredEnv = {
  HYPERDRIVE: {
    connectionString: 'postgres://localhost/geoswap'
  } as Hyperdrive,
  BETTER_AUTH_SECRET: 'a'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:5174',
  OAUTH_PROXY_SECRET: 'b'.repeat(32),
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret'
}

describe('createAuth', () => {
  it('enables email and password authentication', () => {
    const auth = createAuth(configuredEnv as Env)

    expect(auth.options.emailAndPassword?.enabled).toBe(true)
  })

  it('uses direct OAuth callbacks for local development', () => {
    expect(shouldUseOAuthProxy('http://localhost:5174')).toBe(false)
    expect(shouldUseOAuthProxy('http://127.0.0.1:5174')).toBe(false)
    expect(shouldUseOAuthProxy('http://[::1]:5174')).toBe(false)
  })

  it('keeps the OAuth proxy for production and deploy previews', () => {
    expect(shouldUseOAuthProxy('https://geoswap.io')).toBe(true)
    expect(
      shouldUseOAuthProxy('https://abc123-geoswap-web.mttwllms.workers.dev')
    ).toBe(true)
  })

  it('does not require the proxy secret for a local callback', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        OAUTH_PROXY_SECRET: undefined
      } as unknown as Env)
    ).not.toThrow()
  })

  it('requires the proxy secret outside local development', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        BETTER_AUTH_URL: 'https://geoswap.io',
        OAUTH_PROXY_SECRET: undefined
      } as unknown as Env)
    ).toThrow('Missing auth binding: OAUTH_PROXY_SECRET')
  })

  it('rate limits production and previews, not local development', () => {
    expect(shouldRateLimit('https://geoswap.io')).toBe(true)
    expect(
      shouldRateLimit('https://abc123-geoswap-web.mttwllms.workers.dev')
    ).toBe(true)
    expect(shouldRateLimit('http://localhost:5174')).toBe(false)
    expect(shouldRateLimit('http://127.0.0.1:5174')).toBe(false)
  })

  it('turns rate limiting on in production regardless of NODE_ENV', () => {
    const auth = createAuth({
      ...configuredEnv,
      BETTER_AUTH_URL: 'https://geoswap.io'
    } as Env)

    expect(auth.options.rateLimit).toMatchObject({
      enabled: true,
      storage: 'database'
    })
  })

  it('reads the client IP from the header Cloudflare controls', () => {
    const auth = createAuth(configuredEnv as Env)

    expect(auth.options.advanced?.ipAddress?.ipAddressHeaders).toEqual([
      'cf-connecting-ip'
    ])
  })

  it('requires a verified email before an email and password sign-in', () => {
    const auth = createAuth(configuredEnv as Env)

    expect(auth.options.emailAndPassword).toMatchObject({
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true
    })
    expect(auth.options.emailVerification).toMatchObject({
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true
    })
  })

  describe('auth email links', () => {
    const preview = 'https://abc123-geoswap-web.mttwllms.workers.dev'
    const user = { name: 'Ada', email: 'ada@example.com' }
    // better-auth always builds its links on BETTER_AUTH_URL.
    const verifyUrl =
      'https://geoswap.io/api/auth/verify-email?token=t1&callbackURL=%2Flogin'

    const productionAuth = (send: SendEmail['send']) =>
      createAuth({
        ...configuredEnv,
        BETTER_AUTH_URL: 'https://geoswap.io',
        EMAIL: { send }
      } as unknown as Env)

    const sentText = (send: ReturnType<typeof vi.fn>) =>
      (send.mock.calls[0][0] as { text: string }).text

    it('keeps the request origin only for hosts auth serves', () => {
      const from = (url: string) =>
        emailLinkOrigin('https://geoswap.io', new Request(url))

      expect(from(`${preview}/api/auth/sign-up/email`)).toBe(preview)
      expect(from('http://localhost:5174/api/auth/x')).toBe(
        'http://localhost:5174'
      )
      expect(from('https://geoswap.io/api/auth/x')).toBe('https://geoswap.io')
      expect(from('https://evil.example/api/auth/x')).toBe('https://geoswap.io')
      expect(
        from('https://abc-geoswap-web.mttwllms.workers.dev.evil.example/x')
      ).toBe('https://geoswap.io')
      expect(emailLinkOrigin('https://geoswap.io')).toBe('https://geoswap.io')
    })

    it('sends a preview verification link to the preview', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

      await productionAuth(
        send
      ).options.emailVerification?.sendVerificationEmail?.(
        { user, url: verifyUrl, token: 't1' } as never,
        new Request(`${preview}/api/auth/sign-up/email`)
      )

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'ada@example.com',
          subject: 'Verify your GeoSwap email'
        })
      )
      expect(sentText(send)).toContain(
        `${preview}/api/auth/verify-email?token=t1&callbackURL=%2Flogin`
      )
    })

    it('keeps the reset token out of the URL the server sees', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

      await productionAuth(send).options.emailAndPassword?.sendResetPassword?.(
        {
          user,
          url: 'https://geoswap.io/api/auth/reset-password/t1?callbackURL=',
          token: 't1'
        } as never,
        new Request(`${preview}/api/auth/request-password-reset`)
      )

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Reset your GeoSwap password' })
      )
      expect(sentText(send)).toContain(`${preview}/reset-password#token=t1`)
      expect(sentText(send)).not.toContain('/api/auth/reset-password/')
    })

    it('falls back to BETTER_AUTH_URL without a request', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

      await productionAuth(send).options.emailAndPassword?.sendResetPassword?.(
        { user, url: '', token: 't/1' } as never,
        undefined
      )

      expect(sentText(send)).toContain(
        'https://geoswap.io/reset-password#token=t%2F1'
      )
    })
  })

  it('sends auth email after the response when given the request context', () => {
    const waitUntil = vi.fn()
    const auth = createAuth(
      configuredEnv as Env,
      {
        waitUntil
      } as unknown as ExecutionContext
    )
    const task = Promise.resolve()

    auth.options.advanced?.backgroundTasks?.handler(task)

    expect(waitUntil).toHaveBeenCalledWith(task)
    expect(
      createAuth(configuredEnv as Env).options.advanced?.backgroundTasks
    ).toBeUndefined()
  })

  it('requires the Hyperdrive binding', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        HYPERDRIVE: undefined
      } as unknown as Env)
    ).toThrow('Missing auth binding: HYPERDRIVE')
  })

  it('rejects missing bindings before creating the auth handler', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        GOOGLE_CLIENT_SECRET: '   '
      } as Env)
    ).toThrow('Missing auth binding: GOOGLE_CLIENT_SECRET')
  })
})
