import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

import { user } from './auth'

// A signed-in user's coordinate preferences (precision, axis order, visible
// formats), shared in shape with the extension's settings. Stored as JSON and
// read back through normalizeCoordinatePreferences() in @geoswap/core, so the
// shape can grow without a migration.
export const userPreference = pgTable('user_preference', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  coordinates: jsonb('coordinates').notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull()
})
