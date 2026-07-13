import { describe, expect, it } from 'vitest'

import {
  AuthConfigurationError,
  createAuth,
  getMissingAuthBindings,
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
    expect(
      getMissingAuthBindings({
        ...configuredEnv,
        OAUTH_PROXY_SECRET: undefined
      })
    ).toEqual([])
  })

  it('requires the proxy secret outside local development', () => {
    expect(
      getMissingAuthBindings({
        ...configuredEnv,
        BETTER_AUTH_URL: 'https://geoswap.io',
        OAUTH_PROXY_SECRET: undefined
      })
    ).toEqual(['OAUTH_PROXY_SECRET'])
  })

  it('requires the Hyperdrive binding', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        HYPERDRIVE: undefined
      } as unknown as Env)
    ).toThrow(new AuthConfigurationError(['HYPERDRIVE']))
  })

  it('rejects missing bindings before creating the auth handler', () => {
    expect(() =>
      createAuth({
        ...configuredEnv,
        GOOGLE_CLIENT_SECRET: '   '
      } as Env)
    ).toThrow(new AuthConfigurationError(['GOOGLE_CLIENT_SECRET']))
  })
})
