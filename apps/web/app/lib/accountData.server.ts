import {
  account,
  reverseGeocodeUsage,
  session,
  user,
  userPreference
} from '@geoswap/db/schema'
import type { BetterAuthPlugin } from 'better-auth'
import { createAuthEndpoint, sessionMiddleware } from 'better-auth/api'
import { asc, eq } from 'drizzle-orm'

import { createDb, type Database } from './db.server'

// Everything GeoSwap keeps about one user, for the account page's data
// export. Each query names its columns, so session tokens, OAuth tokens and
// password hashes are never read, let alone returned.
export async function loadAccountData(db: Database, userId: string) {
  const [[profile], signInMethods, sessions, [preferences], usage] =
    await Promise.all([
      db
        .select({
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          image: user.image,
          tier: user.tier,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        })
        .from(user)
        .where(eq(user.id, userId)),
      db
        .select({
          provider: account.providerId,
          accountId: account.accountId,
          createdAt: account.createdAt,
          updatedAt: account.updatedAt
        })
        .from(account)
        .where(eq(account.userId, userId))
        .orderBy(asc(account.createdAt)),
      db
        .select({
          ipAddress: session.ipAddress,
          userAgent: session.userAgent,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
          expiresAt: session.expiresAt
        })
        .from(session)
        .where(eq(session.userId, userId))
        .orderBy(asc(session.createdAt)),
      db
        .select({
          coordinates: userPreference.coordinates,
          updatedAt: userPreference.updatedAt
        })
        .from(userPreference)
        .where(eq(userPreference.userId, userId)),
      db
        .select({
          period: reverseGeocodeUsage.period,
          units: reverseGeocodeUsage.units
        })
        .from(reverseGeocodeUsage)
        .where(eq(reverseGeocodeUsage.userId, userId))
        .orderBy(asc(reverseGeocodeUsage.period))
    ])

  return {
    profile: profile ?? null,
    signInMethods,
    sessions,
    // Null until the user changes a preference.
    preferences: preferences ?? null,
    reverseGeocodingUsage: usage
  }
}

// How the user signs in, by provider: 'credential' is email and password.
export async function loadSignInProviders(db: Database, userId: string) {
  const rows = await db
    .select({ provider: account.providerId })
    .from(account)
    .where(eq(account.userId, userId))

  return rows.map((row) => row.provider)
}

export const getSignInProviders = (env: Env, userId: string) =>
  loadSignInProviders(createDb(env), userId)

// geoswap-data-2026-12-06.json
export const accountDataFileName = (date: Date) =>
  `geoswap-data-${date.toISOString().slice(0, 10)}.json`

// The account page's "Download your data": GET /api/auth/export-data. An auth
// endpoint rather than an app route, so it shares auth's session check and
// rate limiting.
export const accountDataExport = (db: Database) =>
  ({
    id: 'account-data-export',
    endpoints: {
      exportAccountData: createAuthEndpoint(
        '/export-data',
        { method: 'GET', use: [sessionMiddleware] },
        async (ctx) => {
          const exportedAt = new Date()

          ctx.setHeader(
            'Content-Disposition',
            `attachment; filename="${accountDataFileName(exportedAt)}"`
          )
          ctx.setHeader('Cache-Control', 'private, no-store')

          return ctx.json({
            exportedAt: exportedAt.toISOString(),
            ...(await loadAccountData(db, ctx.context.session.user.id))
          })
        }
      )
    }
  }) satisfies BetterAuthPlugin
