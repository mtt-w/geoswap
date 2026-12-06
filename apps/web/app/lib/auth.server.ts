import * as schema from '@geoswap/db/schema'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { betterAuth } from 'better-auth/minimal'
import { bearer, oAuthProxy } from 'better-auth/plugins'

import { createDb } from './db.server'
import { sendEmail } from './email/send.server'
import { passwordResetEmail, verificationEmail } from './email/templates'

const localAuthHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

const isLocalAuthURL = (baseURL: string) =>
  localAuthHosts.has(new URL(baseURL).hostname)

export function shouldUseOAuthProxy(baseURL: string) {
  return !isLocalAuthURL(baseURL)
}

// Rate limiting runs everywhere except local development. better-auth's own
// default turns it on only when NODE_ENV is 'production', which the Worker
// never sets, so it would silently stay off in production.
export function shouldRateLimit(baseURL: string) {
  return !isLocalAuthURL(baseURL)
}

// ctx lets better-auth send email after the response, so a reply for an
// unknown address takes as long as one for a real account. Without it (as in
// getSession) emails are sent before responding.
export function createAuth(env: Env, ctx?: ExecutionContext) {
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
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        sendEmail(
          env,
          user.email,
          await passwordResetEmail({ name: user.name, url })
        )
    },
    emailVerification: {
      sendOnSignUp: true,
      // An unverified sign-in gets a fresh link, so an expired one is no
      // dead end.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) =>
        sendEmail(
          env,
          user.email,
          await verificationEmail({ name: user.name, url })
        )
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET
      }
    },
    rateLimit: {
      enabled: shouldRateLimit(env.BETTER_AUTH_URL),
      // In memory, each Worker instance would keep its own counts, so a
      // client spread across instances and locations would barely be limited.
      storage: 'database'
    },
    advanced: {
      backgroundTasks: ctx
        ? { handler: (promise) => ctx.waitUntil(promise) }
        : undefined,
      ipAddress: {
        // Cloudflare sets CF-Connecting-IP itself and overwrites any value the
        // client sends. better-auth's default, X-Forwarded-For, can arrive
        // with a client-supplied address ahead of Cloudflare's; better-auth
        // then cannot pick one and puts the request in a shared bucket.
        ipAddressHeaders: ['cf-connecting-ip']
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
