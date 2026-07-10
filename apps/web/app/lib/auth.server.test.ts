import { describe, expect, it } from 'vitest'

import { AuthConfigurationError, createAuth } from './auth.server'

const configuredEnv = {
  DATABASE_URL: 'postgres://localhost/geoswap',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:5174',
  OAUTH_PROXY_SECRET: 'b'.repeat(32),
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret'
}

describe('createAuth', () => {
  it('rejects missing bindings before creating the auth handler', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        GOOGLE_CLIENT_SECRET: '   '
      } as Env)
    ).toThrow(new AuthConfigurationError(['GOOGLE_CLIENT_SECRET']))
  })
})
