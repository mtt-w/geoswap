import { createCloudflareContext } from '@/lib/cloudflare.server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Route } from './+types/auth'
import { loader } from './auth'

const loaderArgs = (request: Request, env: Partial<Env>) =>
  ({
    request,
    url: new URL(request.url),
    context: createCloudflareContext(env as Env, {} as ExecutionContext)
  }) as unknown as Route.LoaderArgs

describe('auth API feature gate', () => {
  it('returns not found when the auth flag is unavailable', async () => {
    const response = await loader(
      loaderArgs(new Request('https://geoswap.io/api/auth/get-session'), {})
    )

    expect(response.status).toBe(404)
  })

  it('only checks auth configuration after the auth flag is enabled', async () => {
    const FLAGS = {
      getBooleanValue: async () => true
    } as unknown as Flagship

    await expect(
      loader(
        loaderArgs(
          new Request(
            'https://abc123-geoswap-web.mttwllms.workers.dev/api/auth/get-session'
          ),
          { FLAGS }
        )
      )
    ).rejects.toThrow(/Missing auth binding/)
  })

  it('keeps the production Google callback available to the OAuth proxy', async () => {
    await expect(
      loader(
        loaderArgs(
          new Request(
            'https://geoswap.io/api/auth/callback/google?code=test&state=test'
          ),
          {}
        )
      )
    ).rejects.toThrow(/Missing auth binding/)
  })
})

describe('auth API errors', () => {
  afterEach(() => vi.restoreAllMocks())

  // In production the rate limiter reads the database before better-auth's own
  // error handling, keyed by the client's IP address. A database that can't be
  // reached fails that query with the key among its parameters.
  it('logs a failed rate-limit query without the client’s details', async () => {
    const logged: unknown[] = []
    for (const method of ['error', 'warn', 'info', 'log', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        logged.push(...args)
      })
    }
    const ip = '192.0.2.77'
    const email = 'rate-limit-leak@example.test'

    const response = await loader(
      loaderArgs(
        new Request('https://geoswap.io/api/auth/sign-in/email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://geoswap.io',
            'cf-connecting-ip': ip
          },
          body: JSON.stringify({ email, password: 'a-password' })
        }),
        {
          FLAGS: {
            getBooleanValue: async () => true
          } as unknown as Flagship,
          HYPERDRIVE: {
            connectionString: 'postgres://user:pass@127.0.0.1:1/geoswap'
          } as Hyperdrive,
          BETTER_AUTH_SECRET: 'a'.repeat(32),
          BETTER_AUTH_URL: 'https://geoswap.io',
          OAUTH_PROXY_SECRET: 'b'.repeat(32),
          GOOGLE_CLIENT_ID: 'google-client-id',
          GOOGLE_CLIENT_SECRET: 'google-client-secret'
        }
      )
    )

    expect(response.status).toBe(500)
    expect(logged.length).toBeGreaterThan(0)
    const output = JSON.stringify(
      logged.map((entry) =>
        entry instanceof Error
          ? `${entry.message} ${entry.stack}`
          : String(entry)
      )
    )
    expect(output).not.toContain(ip)
    expect(output).not.toContain(email)
  })
})
