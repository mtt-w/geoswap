import { Pool } from 'pg'
import { afterAll, describe, expect, it } from 'vitest'

import { createAuth } from './auth.server'

// better-auth's rate limiter against a real Postgres, configured as in
// production. Opt-in, because CI has no database:
//   GEOSWAP_TEST_DATABASE_URL=postgres://… npx vitest run auth.server.db
const url = process.env.GEOSWAP_TEST_DATABASE_URL

describe.skipIf(!url)('auth rate limiting (Postgres)', () => {
  // Created on first use: the describe body still runs when skipped, and
  // createAuth throws without a database binding.
  let auth: ReturnType<typeof createAuth> | undefined
  const productionAuth = () =>
    (auth ??= createAuth({
      HYPERDRIVE: { connectionString: url } as Hyperdrive,
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      BETTER_AUTH_URL: 'https://geoswap.io',
      OAUTH_PROXY_SECRET: 'b'.repeat(32),
      GOOGLE_CLIENT_ID: 'google-client-id',
      GOOGLE_CLIENT_SECRET: 'google-client-secret'
    } as Env))
  // Documentation-range addresses, unique per run so reruns start clean.
  const run = Date.now() % 250
  const clientA = `192.0.2.${run + 1}`
  const clientB = `198.51.100.${run + 1}`

  const signIn = (headers: Record<string, string>) =>
    productionAuth().handler(
      new Request('https://geoswap.io/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://geoswap.io',
          ...headers
        },
        body: JSON.stringify({
          email: 'nobody@example.test',
          password: 'not-the-password'
        })
      })
    )

  afterAll(async () => {
    const pool = new Pool({ connectionString: url })
    await pool.query(
      `delete from rate_limit where key like $1 or key like $2`,
      [`${clientA}|%`, `${clientB}|%`]
    )
    await pool.end()
  })

  it('limits sign-in to 3 attempts per 10 seconds per client', async () => {
    const statuses = []
    for (let attempt = 0; attempt < 4; attempt++) {
      statuses.push((await signIn({ 'cf-connecting-ip': clientA })).status)
    }

    expect(statuses.slice(0, 3)).not.toContain(429)
    expect(statuses[3]).toBe(429)
  })

  it('ignores a client-supplied X-Forwarded-For', async () => {
    // Still client A by CF-Connecting-IP, so still limited, whatever
    // X-Forwarded-For claims.
    const response = await signIn({
      'cf-connecting-ip': clientA,
      'x-forwarded-for': clientB
    })

    expect(response.status).toBe(429)
  })

  it('counts each client separately', async () => {
    const response = await signIn({ 'cf-connecting-ip': clientB })

    expect(response.status).not.toBe(429)
  })
})
