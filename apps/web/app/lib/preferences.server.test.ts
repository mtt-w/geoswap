import { defaultCoordinatePreferences } from '@geoswap/core'
import { userPreference } from '@geoswap/db/schema'
import { describe, expect, it, vi } from 'vitest'

import type { Database } from './db.server'
import {
  loadCoordinatePreferences,
  saveCoordinatePreferences
} from './preferences.server'

// Just the query chains the helpers use, recording what they were given.
const fakeDb = (rows: unknown[] = []) => {
  const limit = vi.fn().mockResolvedValue(rows)
  const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined)
  const values = vi.fn(() => ({ onConflictDoUpdate }))
  const insert = vi.fn(() => ({ values }))
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit }) }) }),
    insert
  } as unknown as Database

  return { db, insert, values, onConflictDoUpdate }
}

describe('loadCoordinatePreferences', () => {
  it('returns the defaults when nothing is saved', async () => {
    const { db } = fakeDb()

    await expect(loadCoordinatePreferences(db, 'user-1')).resolves.toEqual(
      defaultCoordinatePreferences
    )
  })

  it('completes a partial saved row with the defaults', async () => {
    const { db } = fakeDb([
      { coordinates: { coordinateOrder: 'xy', outputFormats: { wkt: false } } }
    ])

    const preferences = await loadCoordinatePreferences(db, 'user-1')

    expect(preferences).toMatchObject({
      coordinateOrder: 'xy',
      precisionMode: 'basic',
      basicPrecision: 'medium'
    })
    expect(preferences.outputFormats.wkt).toBe(false)
    expect(preferences.outputFormats.dms).toBe(true)
  })

  it('falls back to the defaults for a corrupt saved row', async () => {
    const { db } = fakeDb([{ coordinates: 'not preferences' }])

    await expect(loadCoordinatePreferences(db, 'user-1')).resolves.toEqual(
      defaultCoordinatePreferences
    )
  })
})

describe('saveCoordinatePreferences', () => {
  it('upserts the normalized preferences for the user', async () => {
    const { db, insert, values, onConflictDoUpdate } = fakeDb()

    const saved = await saveCoordinatePreferences(db, 'user-1', {
      coordinateOrder: 'xy',
      basicPrecision: 'high',
      isPro: true,
      advancedPrecision: { decimal: 99 }
    })

    expect(saved).not.toHaveProperty('isPro')
    expect(saved.coordinateOrder).toBe('xy')
    expect(saved.advancedPrecision.decimal).toBe(15)
    expect(insert).toHaveBeenCalledWith(userPreference)
    expect(values).toHaveBeenCalledWith({
      userId: 'user-1',
      coordinates: saved
    })
    expect(onConflictDoUpdate).toHaveBeenCalledWith({
      target: userPreference.userId,
      set: { coordinates: saved, updatedAt: expect.any(Date) }
    })
  })

  it('saves the defaults for input that is not preferences', async () => {
    const { db } = fakeDb()

    await expect(
      saveCoordinatePreferences(db, 'user-1', 'drop table')
    ).resolves.toEqual(defaultCoordinatePreferences)
  })
})
