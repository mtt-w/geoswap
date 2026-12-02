import type { Database } from '@/lib/db.server'
import {
  reverseGeocodeCache,
  reverseGeocodePoolUsage,
  reverseGeocodeUsage
} from '@geoswap/db/schema'
import { and, eq, sql } from 'drizzle-orm'

import type { CacheKey } from './keys'
import type { Place } from './types'

export interface CachedPlace {
  key: CacheKey
  place: Place | null
  fetchedAt: Date
}

// The persistence reverse geocoding needs: the user's monthly units and the
// shared result cache. Kept behind an interface so the lookup logic tests
// without a database.
export interface GeocodeStore {
  // Adds units to the period if the total stays within the limit. Returns
  // the new total, or null when the units would pass the limit.
  reserve(
    userId: string,
    period: string,
    units: number,
    limit: number
  ): Promise<number | null>
  refund(userId: string, period: string, units: number): Promise<void>
  used(userId: string, period: string): Promise<number>
  // The same, for a shared pool such as the homepage preview's.
  reservePool(
    pool: string,
    period: string,
    units: number,
    limit: number
  ): Promise<number | null>
  refundPool(pool: string, period: string, units: number): Promise<void>
  // Keys must share provider, detail and language.
  readCache(keys: CacheKey[]): Promise<CachedPlace[]>
  writeCache(
    entries: Array<{ key: CacheKey; place: Place | null }>
  ): Promise<void>
}

export function createGeocodeStore(db: Database): GeocodeStore {
  return {
    async reserve(userId, period, units, limit) {
      if (units > limit) return null

      // One statement, so two concurrent lookups cannot both pass the limit.
      const rows = await db
        .insert(reverseGeocodeUsage)
        .values({ userId, period, units })
        .onConflictDoUpdate({
          target: [reverseGeocodeUsage.userId, reverseGeocodeUsage.period],
          set: { units: sql`${reverseGeocodeUsage.units} + ${units}` },
          setWhere: sql`${reverseGeocodeUsage.units} + ${units} <= ${limit}`
        })
        .returning({ units: reverseGeocodeUsage.units })

      return rows[0]?.units ?? null
    },

    async refund(userId, period, units) {
      if (units <= 0) return

      await db
        .update(reverseGeocodeUsage)
        .set({
          units: sql`greatest(${reverseGeocodeUsage.units} - ${units}, 0)`
        })
        .where(
          and(
            eq(reverseGeocodeUsage.userId, userId),
            eq(reverseGeocodeUsage.period, period)
          )
        )
    },

    async used(userId, period) {
      const [row] = await db
        .select({ units: reverseGeocodeUsage.units })
        .from(reverseGeocodeUsage)
        .where(
          and(
            eq(reverseGeocodeUsage.userId, userId),
            eq(reverseGeocodeUsage.period, period)
          )
        )
        .limit(1)

      return row?.units ?? 0
    },

    async reservePool(pool, period, units, limit) {
      if (units > limit) return null

      const rows = await db
        .insert(reverseGeocodePoolUsage)
        .values({ pool, period, units })
        .onConflictDoUpdate({
          target: [
            reverseGeocodePoolUsage.pool,
            reverseGeocodePoolUsage.period
          ],
          set: { units: sql`${reverseGeocodePoolUsage.units} + ${units}` },
          setWhere: sql`${reverseGeocodePoolUsage.units} + ${units} <= ${limit}`
        })
        .returning({ units: reverseGeocodePoolUsage.units })

      return rows[0]?.units ?? null
    },

    async refundPool(pool, period, units) {
      if (units <= 0) return

      await db
        .update(reverseGeocodePoolUsage)
        .set({
          units: sql`greatest(${reverseGeocodePoolUsage.units} - ${units}, 0)`
        })
        .where(
          and(
            eq(reverseGeocodePoolUsage.pool, pool),
            eq(reverseGeocodePoolUsage.period, period)
          )
        )
    },

    async readCache(keys) {
      const [first] = keys
      if (!first) return []

      const pairs = sql.join(
        keys.map((key) => sql`(${key.latE4}::integer, ${key.lonE4}::integer)`),
        sql`, `
      )
      const rows = await db
        .select()
        .from(reverseGeocodeCache)
        .where(
          and(
            eq(reverseGeocodeCache.provider, first.provider),
            eq(reverseGeocodeCache.detail, first.detail),
            eq(reverseGeocodeCache.language, first.language),
            sql`(${reverseGeocodeCache.latE4}, ${reverseGeocodeCache.lonE4}) in (${pairs})`
          )
        )

      return rows.map((row) => ({
        key: { ...first, latE4: row.latE4, lonE4: row.lonE4 },
        place: (row.place as Place | null) ?? null,
        fetchedAt: row.fetchedAt
      }))
    },

    async writeCache(entries) {
      if (entries.length === 0) return

      await db
        .insert(reverseGeocodeCache)
        .values(
          entries.map(({ key, place }) => ({
            ...key,
            place,
            fetchedAt: new Date()
          }))
        )
        .onConflictDoUpdate({
          target: [
            reverseGeocodeCache.provider,
            reverseGeocodeCache.detail,
            reverseGeocodeCache.language,
            reverseGeocodeCache.latE4,
            reverseGeocodeCache.lonE4
          ],
          set: {
            place: sql`excluded.place`,
            fetchedAt: sql`excluded.fetched_at`
          }
        })
    }
  }
}
