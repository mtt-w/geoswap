import { account, session, user } from '@geoswap/db/schema'
import { getTableName, type Column, type Table } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import {
  accountDataFileName,
  loadAccountData,
  loadSignInProviders
} from './accountData.server'
import type { Database } from './db.server'

// Just the query chains loadAccountData uses: each select answers with its
// table's rows and records the columns it asked for.
const fakeDb = (rows: Record<string, unknown[]>) => {
  const selected: Column[] = []
  const db = {
    select: (columns: Record<string, Column>) => {
      selected.push(...Object.values(columns))

      return {
        from: (table: Table) => {
          const result = rows[getTableName(table)] ?? []
          const where = () =>
            Object.assign(Promise.resolve(result), {
              orderBy: () => Promise.resolve(result)
            })

          return { where }
        }
      }
    }
  } as unknown as Database

  return { db, selected }
}

const createdAt = new Date('2026-11-01T12:00:00Z')

describe('loadAccountData', () => {
  it('collects the profile, sign-ins, sessions, preferences and usage', async () => {
    const { db } = fakeDb({
      user: [{ name: 'Ada', email: 'ada@example.com', tier: 'free' }],
      account: [{ provider: 'google', accountId: 'g-1', createdAt }],
      session: [{ ipAddress: '192.0.2.1', userAgent: 'Firefox', createdAt }],
      user_preference: [{ coordinates: { coordinateOrder: 'xy' } }],
      reverse_geocode_usage: [{ period: '2026-11', units: 4 }]
    })

    await expect(loadAccountData(db, 'user-1')).resolves.toEqual({
      profile: { name: 'Ada', email: 'ada@example.com', tier: 'free' },
      signInMethods: [{ provider: 'google', accountId: 'g-1', createdAt }],
      sessions: [{ ipAddress: '192.0.2.1', userAgent: 'Firefox', createdAt }],
      preferences: { coordinates: { coordinateOrder: 'xy' } },
      reverseGeocodingUsage: [{ period: '2026-11', units: 4 }]
    })
  })

  it('returns nulls and empty lists for a user with nothing saved', async () => {
    const { db } = fakeDb({})

    await expect(loadAccountData(db, 'user-1')).resolves.toEqual({
      profile: null,
      signInMethods: [],
      sessions: [],
      preferences: null,
      reverseGeocodingUsage: []
    })
  })

  it('never reads tokens, password hashes or internal ids', async () => {
    const { db, selected } = fakeDb({})

    await loadAccountData(db, 'user-1')

    for (const secret of [
      user.id,
      session.id,
      session.token,
      account.id,
      account.password,
      account.accessToken,
      account.refreshToken,
      account.idToken
    ]) {
      expect(selected).not.toContain(secret)
    }
    expect(selected.length).toBeGreaterThan(0)
  })
})

describe('loadSignInProviders', () => {
  it('lists the providers, and reads nothing else', async () => {
    const { db, selected } = fakeDb({
      account: [{ provider: 'credential' }, { provider: 'google' }]
    })

    await expect(loadSignInProviders(db, 'user-1')).resolves.toEqual([
      'credential',
      'google'
    ])
    expect(selected).toEqual([account.providerId])
  })
})

describe('accountDataFileName', () => {
  it('names the file by the UTC export date', () => {
    expect(accountDataFileName(new Date('2026-12-06T23:30:00Z'))).toBe(
      'geoswap-data-2026-12-06.json'
    )
  })
})
