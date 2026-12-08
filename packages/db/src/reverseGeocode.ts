import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp
} from 'drizzle-orm/pg-core'

import { user } from './auth'

// Reverse geocoding results, shared by every user. The key is the point
// rounded to 4 decimal places (about 11 m) as integers, plus the provider,
// detail level and language that produced it, so results from different
// providers or detail levels never mix. A null place means the provider was
// asked and found nothing. No user id is stored here.
export const reverseGeocodeCache = pgTable(
  'reverse_geocode_cache',
  {
    provider: text('provider').notNull(),
    detail: text('detail').notNull(),
    language: text('language').notNull(),
    latE4: integer('lat_e4').notNull(),
    lonE4: integer('lon_e4').notNull(),
    place: jsonb('place'),
    fetchedAt: timestamp('fetched_at').defaultNow().notNull()
  },
  (table) => [
    primaryKey({
      columns: [
        table.provider,
        table.detail,
        table.language,
        table.latE4,
        table.lonE4
      ]
    })
  ]
)

// Location units each user has spent per calendar month (UTC, 'YYYY-MM').
// Counts only: no coordinates or place names.
export const reverseGeocodeUsage = pgTable(
  'reverse_geocode_usage',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    period: text('period').notNull(),
    units: integer('units').notNull().default(0)
  },
  (table) => [primaryKey({ columns: [table.userId, table.period] })]
)

// Location units spent per calendar month by a shared pool rather than a user:
// the homepage preview for visitors who are not signed in, one pool per
// environment ('homepage:production', 'homepage:preview', 'homepage:local').
// Counts only. Unused since the homepage shows the offline country instead
// (2026-12-08); dropping the table is its own migration, once that has
// deployed.
export const reverseGeocodePoolUsage = pgTable(
  'reverse_geocode_pool_usage',
  {
    pool: text('pool').notNull(),
    period: text('period').notNull(),
    units: integer('units').notNull().default(0)
  },
  (table) => [primaryKey({ columns: [table.pool, table.period] })]
)
