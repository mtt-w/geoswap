import * as schema from '@geoswap/db/schema'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { betterAuth } from 'better-auth/minimal'
import { oAuthProxy } from 'better-auth/plugins'

import { createDb } from './db.server'

const authBindingNames = [
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET'
] as const

type StringAuthBindingName = (typeof authBindingNames)[number]
type AuthBindingName =
  | StringAuthBindingName
  | 'HYPERDRIVE'
  | 'OAUTH_PROXY_SECRET'
type AuthEnvironment = Pick<Env, StringAuthBindingName> &
  Partial<Pick<Env, 'HYPERDRIVE' | 'OAUTH_PROXY_SECRET'>>

const localAuthHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

export function shouldUseOAuthProxy(baseURL: string) {
  return !localAuthHosts.has(new URL(baseURL).hostname)
}

export class AuthConfigurationError extends Error {
  constructor(readonly missingBindings: AuthBindingName[]) {
    super(`Missing authentication bindings: ${missingBindings.join(', ')}`)
    this.name = 'AuthConfigurationError'
  }
}

export function getMissingAuthBindings(env: AuthEnvironment) {
  const missingBindings: AuthBindingName[] = authBindingNames.filter(
    (name) => !env[name]?.trim()
  )

  if (!env.HYPERDRIVE?.connectionString) {
    missingBindings.unshift('HYPERDRIVE')
  }

  if (
    env.BETTER_AUTH_URL &&
    shouldUseOAuthProxy(env.BETTER_AUTH_URL) &&
    !env.OAUTH_PROXY_SECRET?.trim()
  ) {
    missingBindings.push('OAUTH_PROXY_SECRET')
  }

  return missingBindings
}

export function createAuth(env: Env) {
  const missingBindings = getMissingAuthBindings(env)

  if (missingBindings.length > 0) {
    throw new AuthConfigurationError(missingBindings)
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
    plugins: shouldUseOAuthProxy(env.BETTER_AUTH_URL)
      ? [
          oAuthProxy({
            productionURL: 'https://geoswap.io',
            secret: env.OAUTH_PROXY_SECRET
          })
        ]
      : []
  })
}
