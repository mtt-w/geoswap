import * as schema from '@geoswap/db/schema'
import { is } from 'drizzle-orm'
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  authEventName,
  createAuth,
  emailLinkOrigin,
  isEmailChangeToken,
  logAuthEvent,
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

  it('drops Google’s tokens from every account write', async () => {
    const { account } = createAuth(configuredEnv as Env).options.databaseHooks!
    const tokens = {
      accessToken: 'access',
      refreshToken: 'refresh',
      idToken: 'id',
      accessTokenExpiresAt: new Date(),
      refreshTokenExpiresAt: new Date()
    }
    const cleared = {
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null
    }

    await expect(
      account?.create?.before?.({
        providerId: 'google',
        accountId: 'g-1',
        ...tokens
      } as never)
    ).resolves.toEqual({
      data: { providerId: 'google', accountId: 'g-1', ...cleared }
    })
    await expect(account?.update?.before?.(tokens as never)).resolves.toEqual({
      data: cleared
    })
  })

  it('links Google only from the account page, to the same email', () => {
    const auth = createAuth(configuredEnv as Env)

    expect(auth.options.account?.accountLinking).toEqual({
      enabled: true,
      disableImplicitLinking: true,
      trustedProviders: [],
      allowDifferentEmails: false,
      allowUnlinkingAll: false
    })
  })

  it('changes email only after both addresses confirm', () => {
    const { changeEmail } = createAuth(configuredEnv as Env).options.user ?? {}

    expect(changeEmail?.enabled).toBe(true)
    expect(changeEmail?.sendChangeEmailConfirmation).toBeTypeOf('function')
    expect(changeEmail).not.toHaveProperty('updateEmailWithoutVerification')
  })

  it('deletes accounts only after an email confirmation', () => {
    const { deleteUser } = createAuth(configuredEnv as Env).options.user ?? {}

    expect(deleteUser?.enabled).toBe(true)
    expect(deleteUser?.sendDeleteAccountVerification).toBeTypeOf('function')
  })

  it('limits the account endpoints that send email or read every table', () => {
    const auth = createAuth(configuredEnv as Env)
    const limit = { window: 60, max: 3 }

    expect(auth.options.rateLimit?.customRules).toEqual({
      '/change-email': limit,
      '/delete-user': limit,
      '/export-data': limit
    })
  })

  it('requires a session to export account data', async () => {
    const response = await createAuth(configuredEnv as Env).handler(
      new Request('http://localhost:5174/api/auth/export-data')
    )

    expect(response.status).toBe(401)
  })

  // Deleting the user row must take every row that names the user with it.
  it('removes every user-owned row with the user', () => {
    const userTables = Object.values(schema)
      .flatMap((value) => (is(value, PgTable) ? [getTableConfig(value)] : []))
      .filter(({ columns }) => columns.some(({ name }) => name === 'user_id'))

    expect(userTables.map(({ name }) => name).sort()).toEqual([
      'account',
      'reverse_geocode_usage',
      'session',
      'user_preference'
    ])

    for (const table of userTables) {
      const references = table.foreignKeys.map((key) => key.reference())

      expect(references, table.name).toContainEqual(
        expect.objectContaining({
          columns: [expect.objectContaining({ name: 'user_id' })],
          foreignColumns: [schema.user.id]
        })
      )
      expect(
        table.foreignKeys.map((key) => key.onDelete),
        table.name
      ).toEqual(['cascade'])
    }
  })

  describe('logging', () => {
    const token = 'synthetic-token-1234567890'
    const email = 'leak-check@example.test'

    afterEach(() => vi.restoreAllMocks())

    it('logs an error’s code or name, never its details', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const failure = Object.assign(new Error(`params: ${token}`), {
        code: '57P01',
        cause: new Error(email)
      })

      logAuthEvent(
        'error',
        `Failed query: select 1
params: ${token}`,
        failure,
        { email },
        new TypeError(email)
      )

      expect(error).toHaveBeenCalledWith(
        '[Better Auth] Failed query',
        '57P01',
        'TypeError'
      )
    })

    it.each([
      ['Invalid origin: https://evil.example/?a=1', 'Invalid origin'],
      ['Invalid callbackURL: //evil.example', 'Invalid callbackURL'],
      [
        "If it's a valid URL, please add https://evil.example to trustedOrigins in your auth config",
        "If it's a valid URL, please add … to trustedOrigins in your auth config"
      ],
      [
        'Sign-up attempt for existing email: ada@example.com',
        'Sign-up attempt for existing email'
      ],
      ['Code not found', 'Code not found'],
      [
        'Google sign-in rejected: id token hosted domain (hd) "ada.example" does not match',
        'Google sign-in rejected'
      ],
      [
        'The role name "ada" is already taken',
        'The role name … is already taken'
      ],
      ['Unexpected token < in JSON', 'Auth event'],
      ['', 'Auth event']
    ])('logs %j as the event %j', (message, name) => {
      expect(authEventName(message)).toBe(name)
    })

    // A database that can't be reached fails every query, with the query's
    // parameters in the error.
    it('keeps tokens and emails out of the logs when the database fails', async () => {
      const logged: unknown[] = []
      for (const method of ['error', 'warn', 'info', 'log', 'debug'] as const) {
        vi.spyOn(console, method).mockImplementation((...args) => {
          logged.push(...args)
        })
      }
      const auth = createAuth({
        ...configuredEnv,
        HYPERDRIVE: {
          connectionString: 'postgres://user:pass@127.0.0.1:1/geoswap'
        } as Hyperdrive
      } as Env)
      const post = (path: string, body: object) =>
        auth.handler(
          new Request(`http://localhost:5174/api/auth${path}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Origin: 'http://localhost:5174'
            },
            body: JSON.stringify(body)
          })
        )

      const responses = await Promise.all([
        post('/reset-password', { token, newPassword: 'a-new-password' }),
        post('/sign-in/email', { email, password: 'a-password' })
      ])

      expect(responses.map((response) => response.status)).toEqual([500, 500])
      expect(logged.length).toBeGreaterThan(0)
      expect(JSON.stringify(logged.map(String))).not.toContain(token)
      expect(JSON.stringify(logged.map(String))).not.toContain(email)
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

    // Signed by better-auth in practice; only the payload is read.
    const jwt = (payload: object) =>
      [{ alg: 'HS256' }, payload, 'signature']
        .map((part) =>
          typeof part === 'string'
            ? part
            : btoa(JSON.stringify(part)).replace(/=+$/, '')
        )
        .join('.')

    it('tells an email change token from a signup one', () => {
      expect(
        isEmailChangeToken(
          jwt({ email: 'ada@example.com', updateTo: 'new@example.com' })
        )
      ).toBe(true)
      expect(isEmailChangeToken(jwt({ email: 'ada@example.com' }))).toBe(false)
      expect(isEmailChangeToken('not-a-token')).toBe(false)
    })

    it('asks the new address to confirm an email change', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })
      const token = jwt({
        email: 'ada@example.com',
        updateTo: 'new@example.com',
        requestType: 'change-email-verification'
      })

      await productionAuth(
        send
      ).options.emailVerification?.sendVerificationEmail?.(
        {
          user: { ...user, email: 'new@example.com' },
          url: `https://geoswap.io/api/auth/verify-email?token=${token}&callbackURL=%2Fapp%2Faccount`,
          token
        } as never,
        new Request(`${preview}/api/auth/verify-email`)
      )

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'new@example.com',
          subject: 'Confirm your new GeoSwap email'
        })
      )
      expect(sentText(send)).toContain(
        `${preview}/api/auth/verify-email?token=`
      )
    })

    it('asks the current address to approve an email change', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

      await productionAuth(
        send
      ).options.user?.changeEmail?.sendChangeEmailConfirmation?.(
        {
          user,
          newEmail: 'new@example.com',
          url: 'https://geoswap.io/api/auth/verify-email?token=t1&callbackURL=%2Fapp%2Faccount',
          token: 't1'
        } as never,
        new Request(`${preview}/api/auth/change-email`)
      )

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'ada@example.com',
          subject: 'Approve your GeoSwap email change'
        })
      )
      expect(sentText(send)).toContain('new@example.com')
      expect(sentText(send)).toContain(
        `${preview}/api/auth/verify-email?token=t1&callbackURL=%2Fapp%2Faccount`
      )
    })

    it('sends the deletion token to the account page, in the fragment', async () => {
      const send = vi.fn().mockResolvedValue({ messageId: 'm1' })

      await productionAuth(
        send
      ).options.user?.deleteUser?.sendDeleteAccountVerification?.(
        {
          user,
          url: 'https://geoswap.io/api/auth/delete-user/callback?token=t1&callbackURL=%2F',
          token: 't1'
        } as never,
        new Request(`${preview}/api/auth/delete-user`)
      )

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'ada@example.com',
          subject: 'Confirm deleting your GeoSwap account'
        })
      )
      expect(sentText(send)).toContain(`${preview}/app/account#delete-token=t1`)
      expect(sentText(send)).not.toContain('/api/auth/delete-user')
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
