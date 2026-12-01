import {
  normalizeCoordinatePreferences,
  type CoordinatePreferences,
  type CoordinatePreferencesInput
} from '@geoswap/core'
import { userPreference } from '@geoswap/db/schema'
import { eq } from 'drizzle-orm'

import { createDb, type Database } from './db.server'

// The signed-in user's coordinate preferences, or the defaults when none are
// saved yet. Stored values pass through the normalizer, so older or partial
// rows still read back complete.
export async function loadCoordinatePreferences(
  db: Database,
  userId: string
): Promise<CoordinatePreferences> {
  const [row] = await db
    .select({ coordinates: userPreference.coordinates })
    .from(userPreference)
    .where(eq(userPreference.userId, userId))
    .limit(1)

  return normalizeCoordinatePreferences(
    row?.coordinates as CoordinatePreferencesInput | undefined
  )
}

// Saves untrusted input as a complete, normalized set of preferences: unknown
// fields are dropped and numbers clamped before anything is written.
export async function saveCoordinatePreferences(
  db: Database,
  userId: string,
  input: unknown
): Promise<CoordinatePreferences> {
  const coordinates = normalizeCoordinatePreferences(
    input as CoordinatePreferencesInput
  )

  await db
    .insert(userPreference)
    .values({ userId, coordinates })
    .onConflictDoUpdate({
      target: userPreference.userId,
      set: { coordinates, updatedAt: new Date() }
    })

  return coordinates
}

export const getCoordinatePreferences = (env: Env, userId: string) =>
  loadCoordinatePreferences(createDb(env), userId)

export const setCoordinatePreferences = (
  env: Env,
  userId: string,
  input: unknown
) => saveCoordinatePreferences(createDb(env), userId, input)
