import type { Database } from '@/lib/db.server'
import {
  geocodeCache,
  geocodePoolUsage,
  geocodeUsage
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
        .insert(geocodeUsage)
        .values({ userId, period, units })
        .onConflictDoUpdate({
          target: [geocodeUsage.userId, geocodeUsage.period],
          set: { units: sql`${geocodeUsage.units} + ${units}` },
          setWhere: sql`${geocodeUsage.units} + ${units} <= ${limit}`
        })
        .returning({ units: geocodeUsage.units })

      return rows[0]?.units ?? null
    },

    async refund(userId, period, units) {
      if (units <= 0) return

      await db
        .update(geocodeUsage)
        .set({ units: sql`greatest(${geocodeUsage.units} - ${units}, 0)` })
        .where(
          and(eq(geocodeUsage.userId, userId), eq(geocodeUsage.period, period))
        )
    },

    async used(userId, period) {
      const [row] = await db
        .select({ units: geocodeUsage.units })
        .from(geocodeUsage)
        .where(
          and(eq(geocodeUsage.userId, userId), eq(geocodeUsage.period, period))
        )
        .limit(1)

      return row?.units ?? 0
    },

    async reservePool(pool, period, units, limit) {
      if (units > limit) return null

      const rows = await db
        .insert(geocodePoolUsage)
        .values({ pool, period, units })
        .onConflictDoUpdate({
          target: [geocodePoolUsage.pool, geocodePoolUsage.period],
          set: { units: sql`${geocodePoolUsage.units} + ${units}` },
          setWhere: sql`${geocodePoolUsage.units} + ${units} <= ${limit}`
        })
        .returning({ units: geocodePoolUsage.units })

      return rows[0]?.units ?? null
    },

    async refundPool(pool, period, units) {
      if (units <= 0) return

      await db
        .update(geocodePoolUsage)
        .set({ units: sql`greatest(${geocodePoolUsage.units} - ${units}, 0)` })
        .where(
          and(
            eq(geocodePoolUsage.pool, pool),
            eq(geocodePoolUsage.period, period)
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
        .from(geocodeCache)
        .where(
          and(
            eq(geocodeCache.provider, first.provider),
            eq(geocodeCache.detail, first.detail),
            eq(geocodeCache.language, first.language),
            sql`(${geocodeCache.latE4}, ${geocodeCache.lonE4}) in (${pairs})`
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
        .insert(geocodeCache)
        .values(
          entries.map(({ key, place }) => ({
            ...key,
            place,
            fetchedAt: new Date()
          }))
        )
        .onConflictDoUpdate({
          target: [
            geocodeCache.provider,
            geocodeCache.detail,
            geocodeCache.language,
            geocodeCache.latE4,
            geocodeCache.lonE4
          ],
          set: {
            place: sql`excluded.place`,
            fetchedAt: sql`excluded.fetched_at`
          }
        })
    }
  }
}
