import * as schema from '@geoswap/db/schema'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { betterAuth } from 'better-auth/minimal'
import { oAuthProxy } from 'better-auth/plugins'

import { createDb } from './db.server'

const authBindingNames = [
  'DATABASE_URL',
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
  'OAUTH_PROXY_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET'
] as const

type AuthBindingName = (typeof authBindingNames)[number]
type AuthEnvironment = Pick<Env, AuthBindingName>

export class AuthConfigurationError extends Error {
  constructor(readonly missingBindings: AuthBindingName[]) {
    super(`Missing authentication bindings: ${missingBindings.join(', ')}`)
    this.name = 'AuthConfigurationError'
  }
}

export function getMissingAuthBindings(env: AuthEnvironment) {
  return authBindingNames.filter((name) => !env[name]?.trim())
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
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET
      }
    },
    plugins: [
      oAuthProxy({
        productionURL: 'https://geoswap.io',
        secret: env.OAUTH_PROXY_SECRET
      })
    ]
  })
}
