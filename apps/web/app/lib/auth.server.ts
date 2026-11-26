import * as schema from '@geoswap/db/schema'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { betterAuth } from 'better-auth/minimal'
import { bearer, oAuthProxy } from 'better-auth/plugins'

import { createDb } from './db.server'

const localAuthHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

export function shouldUseOAuthProxy(baseURL: string) {
  return !localAuthHosts.has(new URL(baseURL).hostname)
}

export function createAuth(env: Env) {
  const requiredBindings = [
    'BETTER_AUTH_SECRET',
    'BETTER_AUTH_URL',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET'
  ] as const

  for (const name of requiredBindings) {
    if (!env[name]?.trim()) {
      throw new Error(`Missing auth binding: ${name}`)
    }
  }

  if (!env.HYPERDRIVE?.connectionString) {
    throw new Error('Missing auth binding: HYPERDRIVE')
  }

  if (
    shouldUseOAuthProxy(env.BETTER_AUTH_URL) &&
    !env.OAUTH_PROXY_SECRET?.trim()
  ) {
    throw new Error('Missing auth binding: OAUTH_PROXY_SECRET')
  }

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [
      'http://localhost:5174',
      'https://*-geoswap-web.mttwllms.workers.dev'
    ],
    database: drizzleAdapter(createDb(env), {
      provider: 'pg',
      schema
    }),
    emailAndPassword: {
      enabled: true
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET
      }
    },
    user: {
      additionalFields: {
        // input: false — the tier must never be settable from a signup payload.
        tier: { type: 'string', defaultValue: 'free', input: false }
      }
    },
    plugins: [
      // bearer() lets the bulk endpoint accept Authorization: Bearer as well as
      // the session cookie, so the extension can call it once its auth flow exists.
      bearer(),
      ...(shouldUseOAuthProxy(env.BETTER_AUTH_URL)
        ? [
            oAuthProxy({
              productionURL: 'https://geoswap.io',
              secret: env.OAUTH_PROXY_SECRET
            })
          ]
        : [])
    ]
  })
}
