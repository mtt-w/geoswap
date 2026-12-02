import type { Database } from '@/lib/db.server'
import * as schema from '@geoswap/db/schema'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { cacheKeyFor } from './keys'
import { createGeocodeStore } from './store.server'

// The store's SQL against a real Postgres with the migrations applied.
// Opt-in, because CI has no database:
//   GEOSWAP_TEST_DATABASE_URL=postgres://… npx vitest run store.server.db
const url = process.env.GEOSWAP_TEST_DATABASE_URL

describe.skipIf(!url)('createGeocodeStore (Postgres)', () => {
  const pool = new Pool({ connectionString: url })
  const db = drizzle(pool, { schema }) as unknown as Database
  const store = createGeocodeStore(db)
  const userId = `geocode-store-test-${Date.now()}`
  const provider = `test-${Date.now()}`

  beforeAll(async () => {
    await db.insert(schema.user).values({
      id: userId,
      name: 'Store test',
      email: `${userId}@example.test`
    })
  })

  afterAll(async () => {
    await db.delete(schema.user).where(eq(schema.user.id, userId))
    await db
      .delete(schema.reverseGeocodeCache)
      .where(eq(schema.reverseGeocodeCache.provider, provider))
    await db
      .delete(schema.reverseGeocodePoolUsage)
      .where(eq(schema.reverseGeocodePoolUsage.pool, `test:${userId}`))
    await pool.end()
  })

  it('reserves, refuses and refunds a shared pool the same way', async () => {
    const name = `test:${userId}`

    const results = await Promise.all(
      Array.from({ length: 12 }, () => store.reservePool(name, '2026-12', 1, 5))
    )
    expect(results.filter((used) => used !== null)).toHaveLength(5)

    await store.refundPool(name, '2026-12', 2)
    expect(await store.reservePool(name, '2026-12', 2, 5)).toBe(5)
    expect(await store.reservePool(name, '2026-12', 1, 5)).toBeNull()
  })

  it('reserves within the limit, refuses past it, and refunds', async () => {
    expect(await store.reserve(userId, '2026-12', 3, 5)).toBe(3)
    expect(await store.reserve(userId, '2026-12', 2, 5)).toBe(5)
    expect(await store.reserve(userId, '2026-12', 1, 5)).toBeNull()
    expect(await store.used(userId, '2026-12')).toBe(5)

    await store.refund(userId, '2026-12', 2)
    expect(await store.used(userId, '2026-12')).toBe(3)

    await store.refund(userId, '2026-12', 10)
    expect(await store.used(userId, '2026-12')).toBe(0)
  })

  it('refuses a first reservation larger than the limit', async () => {
    expect(await store.reserve(userId, '2026-11', 6, 5)).toBeNull()
    expect(await store.used(userId, '2026-11')).toBe(0)
  })

  it('lets concurrent reservations reach the limit but never pass it', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => store.reserve(userId, '2026-10', 1, 7))
    )

    expect(results.filter((used) => used !== null)).toHaveLength(7)
    expect(await store.used(userId, '2026-10')).toBe(7)
  })

  it('writes, reads and overwrites cache entries by exact grid point', async () => {
    const key = (lat: number, lon: number) =>
      cacheKeyFor(provider, 'locality', 'en', { lat, lon })
    const giza = key(30.0444, 31.2357)
    const ocean = key(0, -140)
    const crossed = key(30.0444, -140) // shares one coordinate with each

    await store.writeCache([
      { key: giza, place: null },
      { key: ocean, place: null }
    ])
    await store.writeCache([
      {
        key: giza,
        place: {
          label: 'Giza',
          locality: 'Giza',
          city: null,
          region: null,
          regionCode: null,
          country: null,
          countryCode: null,
          postcode: null,
          street: null,
          housenumber: null
        }
      }
    ])

    const read = await store.readCache([giza, ocean, crossed])

    expect(read).toHaveLength(2)
    expect(
      read.find((entry) => entry.key.lonE4 === giza.lonE4)?.place
    ).toMatchObject({ label: 'Giza' })
    expect(
      read.find((entry) => entry.key.lonE4 === ocean.lonE4)?.place
    ).toBeNull()
    expect(
      await store.readCache([
        cacheKeyFor(provider, 'locality', 'fr', { lat: 0, lon: -140 })
      ])
    ).toEqual([])
  })
})
