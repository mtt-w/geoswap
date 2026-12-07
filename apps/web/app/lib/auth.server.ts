import { accountDataExport } from '@/lib/accountData.server'
import { logServerError } from '@/lib/logError.server'
import * as schema from '@geoswap/db/schema'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
  isAPIError
} from 'better-auth/api'
import { betterAuth } from 'better-auth/minimal'
import { bearer, oAuthProxy } from 'better-auth/plugins'
import { eq, inArray, like, or } from 'drizzle-orm'

import { createDb, type Database } from './db.server'
import { sendEmail } from './email/send.server'
import {
  approveEmailChangeEmail,
  deleteAccountEmail,
  newEmailVerificationEmail,
  passwordResetEmail,
  verificationEmail
} from './email/templates'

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

const localDevOrigin = 'http://localhost:5174'
// Preview deploys, the same hosts as the preview entry in trustedOrigins.
const previewOrigin =
  /^https:\/\/[a-z0-9-]+-geoswap-web\.mttwllms\.workers\.dev$/

// The origin for links in auth emails. better-auth builds its links from
// BETTER_AUTH_URL, which is production even on preview deploys, so a link
// requested on a preview or in local dev would send the user to the wrong
// host. Use the request's own origin when it's one auth serves.
export function emailLinkOrigin(baseURL: string, request?: Request) {
  const fallback = new URL(baseURL).origin

  if (!request) {
    return fallback
  }

  const origin = new URL(request.url).origin

  return origin === fallback ||
    origin === localDevOrigin ||
    previewOrigin.test(origin)
    ? origin
    : fallback
}

// Moves one of better-auth's links to another origin, keeping its path and
// query.
export function withOrigin(url: string, origin: string) {
  const link = new URL(url)

  return new URL(link.pathname + link.search, origin).toString()
}

// The reset token goes in the fragment, which browsers never send to the
// server, so it can't reach request logs or a Referer header. better-auth's
// own link puts it in the URL path. /reset-password reads it client-side and
// posts it with the new password.
export function passwordResetLink(origin: string, token: string) {
  return `${origin}/reset-password#token=${encodeURIComponent(token)}`
}

// The same for the account deletion token: /app/account reads it client-side and
// asks the user to confirm once more before it deletes anything.
export function deleteAccountLink(origin: string, token: string) {
  return `${origin}/app/account#delete-token=${encodeURIComponent(token)}`
}

// better-auth also sends the new address in an email change through
// sendVerificationEmail. Its token, a JWT better-auth signed, then names that
// address in updateTo, which picks the email-change copy over the signup one.
export function isEmailChangeToken(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')

    return Boolean(JSON.parse(atob(payload)).updateTo)
  } catch {
    return false
  }
}

// The limit better-auth gives password reset emails, 3 a minute per client,
// for the account endpoints that send email or read every table. Without it
// /change-email would allow 3 every 10 seconds, and /delete-user and
// /export-data the default 100.
const accountRateLimit = { window: 60, max: 3 }

// better-auth logs whole errors, and a database error carries its query's
// parameters: verification tokens, user ids and email addresses. Its messages
// also interpolate values, such as a rejected callback URL or Origin header
// ("Invalid origin: …"), an email, or an error's own message ("Failed query:
// …"). So log an event name, the message up to its first colon with any URL,
// address or quoted value removed, and of each error only its code or name.
// A name that still holds anything but plain words falls back to a fixed one.
export function authEventName(message: string) {
  const name = String(message)
    .split('\n')[0]
    .replace(/\S*(?:\/\/|@)\S*/g, '…')
    .replace(/"[^"]*"/g, '…')
    .split(':')[0]
    .trim()

  return /^[\w .,'’()[\]…-]{1,160}$/.test(name) ? name : 'Auth event'
}

export function logAuthEvent(
  level: 'debug' | 'info' | 'warn' | 'error',
  message: string,
  ...args: unknown[]
) {
  const errors = args.flatMap((arg) =>
    arg instanceof Error
      ? ['code' in arg && typeof arg.code === 'string' ? arg.code : arg.name]
      : []
  )

  console[level](`[Better Auth] ${authEventName(message)}`, ...errors)
}

// GeoSwap only signs in with Google and never calls its APIs, so it keeps none
// of Google's tokens: every account write drops them.
const withoutOAuthTokens = <Account extends object>(account: Account) => ({
  data: {
    ...account,
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null
  }
})

// Checks better-auth leaves out of two account changes:
// - /delete-user only checks a password it's given, so an account with one
//   must give it before the deletion email goes out. The emailed token then
//   finishes the deletion on its own.
// - /change-email only asks the current inbox to approve when that address is
//   verified, so an unverified address can't change at all.
// Both are cookie-only. This hook runs before bearer() turns an Authorization
// header into the session cookie, so with both it would check the cookie's
// account while the endpoint acts on the header's.
export const accountChangeGuard = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== '/delete-user' && ctx.path !== '/change-email') {
    return
  }

  if (
    ctx.request?.headers.get('authorization') ||
    ctx.headers?.get('authorization')
  ) {
    throw new APIError('UNAUTHORIZED', {
      code: 'UNAUTHORIZED',
      message: 'Unauthorized'
    })
  }

  const session = await getSessionFromCtx(ctx)

  // getSessionFromCtx answers null when the lookup fails, too. Refuse rather
  // than pass: the endpoint looks the session up again, and a second lookup
  // that works would skip these checks.
  if (!session) {
    throw new APIError('UNAUTHORIZED', {
      code: 'UNAUTHORIZED',
      message: 'Unauthorized'
    })
  }

  if (ctx.path === '/change-email') {
    if (!session.user.emailVerified) {
      throw new APIError('BAD_REQUEST', {
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Verify your current email before changing it.'
      })
    }

    return
  }

  if (ctx.body?.token || ctx.body?.password) {
    return
  }

  const accounts = await ctx.context.internalAdapter.findAccounts(
    session.user.id
  )

  if (accounts.some((account) => account.providerId === 'credential')) {
    throw new APIError('BAD_REQUEST', {
      code: 'PASSWORD_REQUIRED',
      message: 'Enter your password to delete your account.'
    })
  }
})

// Rows better-auth keeps in verification that name the user without a foreign
// key to cascade from: reset and deletion links hold the user's id as their
// value, and the state of an unfinished "Connect Google" holds JSON naming the
// user in link.userId (with their email). Other values are plain strings, so
// candidates are found by text and parsed here, never cast in SQL.
export async function deleteUserVerifications(db: Database, userId: string) {
  const linkPattern = `%"userId":${JSON.stringify(userId).replace(/[\\%_]/g, '\\$&')}%`
  const candidates = await db
    .select({ id: schema.verification.id, value: schema.verification.value })
    .from(schema.verification)
    .where(like(schema.verification.value, linkPattern))
  const linkStates = candidates
    .filter(({ value }) => linkOwner(value) === userId)
    .map(({ id }) => id)

  await db
    .delete(schema.verification)
    .where(
      or(
        eq(schema.verification.value, userId),
        linkStates.length > 0
          ? inArray(schema.verification.id, linkStates)
          : undefined
      )
    )
}

// The user an OAuth state links to, if the value is one.
const linkOwner = (value: string) => {
  try {
    const state: unknown = JSON.parse(value)

    return typeof state === 'object' &&
      state !== null &&
      'link' in state &&
      typeof state.link === 'object' &&
      state.link !== null &&
      'userId' in state.link
      ? state.link.userId
      : undefined
  } catch {
    return undefined
  }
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

  const db = createDb(env)

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [
      localDevOrigin,
      'https://*-geoswap-web.mttwllms.workers.dev'
    ],
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }, request) =>
        sendEmail(
          env,
          user.email,
          await passwordResetEmail({
            name: user.name,
            url: passwordResetLink(
              emailLinkOrigin(env.BETTER_AUTH_URL, request),
              token
            )
          }),
          { userId: user.id }
        )
    },
    emailVerification: {
      sendOnSignUp: true,
      // An unverified sign-in gets a fresh link, so an expired one is no
      // dead end.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url, token }, request) => {
        const email = {
          name: user.name,
          url: withOrigin(url, emailLinkOrigin(env.BETTER_AUTH_URL, request))
        }

        return sendEmail(
          env,
          user.email,
          await (isEmailChangeToken(token)
            ? newEmailVerificationEmail(email)
            : verificationEmail(email)),
          { userId: user.id }
        )
      }
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET
      }
    },
    account: {
      accountLinking: {
        enabled: true,
        // Google links to an existing account only from the signed-in account
        // page. Signing in with Google never links by matching email: Google
        // can keep reporting an address verified after a non-Gmail mailbox
        // changes hands.
        disableImplicitLinking: true,
        // better-auth's defaults, spelled out because each guards an account:
        // no provider is trusted to link on its own, Google links only to the
        // same email, and the last way to sign in can't be removed.
        trustedProviders: [],
        allowDifferentEmails: false,
        allowUnlinkingAll: false
      }
    },
    databaseHooks: {
      account: {
        create: { before: async (account) => withoutOAuthTokens(account) },
        update: { before: async (account) => withoutOAuthTokens(account) }
      }
    },
    hooks: { before: accountChangeGuard },
    logger: { log: logAuthEvent },
    onAPIError: {
      // An error better-auth doesn't answer itself, such as a failed query or
      // a bug in our hooks, would otherwise reach better-call, which logs it
      // whole. Log it like every server error (a failed query redacted,
      // anything else with its message and stack, to debug it) and answer
      // with a plain 500. Its own API errors, such as a 400, pass through
      // unchanged.
      onError: (error) => {
        if (isAPIError(error)) {
          throw error
        }

        logServerError(error, { event: 'Auth request failed' })
        throw new APIError('INTERNAL_SERVER_ERROR')
      }
    },
    rateLimit: {
      enabled: shouldRateLimit(env.BETTER_AUTH_URL),
      // In memory, each Worker instance would keep its own counts, so a
      // client spread across instances and locations would barely be limited.
      storage: 'database',
      customRules: {
        '/change-email': accountRateLimit,
        '/delete-user': accountRateLimit,
        '/export-data': accountRateLimit
      }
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
      },
      // The current address approves a change first, then the new one gets a
      // link through sendVerificationEmail. The email only changes once both
      // are done.
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }, request) =>
          sendEmail(
            env,
            user.email,
            await approveEmailChangeEmail({
              name: user.name,
              newEmail,
              url: withOrigin(
                url,
                emailLinkOrigin(env.BETTER_AUTH_URL, request)
              )
            }),
            { userId: user.id }
          )
      },
      // A hard delete: session, account, user_preference and
      // reverse_geocode_usage rows go with the user (onDelete: 'cascade').
      // Every deletion is confirmed by email, which also covers Google-only
      // accounts that have no password to confirm with. Accounts with a
      // password give it first, before the email is sent.
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: async ({ user, token }, request) =>
          sendEmail(
            env,
            user.email,
            await deleteAccountEmail({
              name: user.name,
              url: deleteAccountLink(
                emailLinkOrigin(env.BETTER_AUTH_URL, request),
                token
              )
            }),
            { userId: user.id }
          ),
        // Once Polar billing ships, add beforeDelete here to cancel an active
        // Pro subscription, or throw an APIError to stop the deletion, so
        // nobody is charged after deleting their account.
        afterDelete: async (user) => {
          await deleteUserVerifications(db, user.id)
        }
      }
    },
    plugins: [
      // bearer() lets the bulk endpoint accept Authorization: Bearer as well as
      // the session cookie, so the extension can call it once its auth flow exists.
      bearer(),
      accountDataExport(db),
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
