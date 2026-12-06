import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearDebugStorage,
  debugStorageEntries,
  readDebugStorage,
  removeDebugStorageEntry
} from './debugStorage'

const { storage } = vi.hoisted(() => ({
  storage: {
    snapshot: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn()
  }
}))

vi.mock('#imports', () => ({ storage }))

describe('debugStorageEntries', () => {
  it('lists every item sorted by name, with its schema version', () => {
    expect(
      debugStorageEntries('sync', {
        submittedValue: '40.446, -79.982',
        submittedValue$: { v: 2 },
        formatFallback: { selectedFormat: 'DMS', detectedFormat: 'DD' },
        userSettings$: { v: 1 },
        userSettings: { precision: 6 }
      })
    ).toEqual([
      {
        key: 'sync:formatFallback',
        area: 'sync',
        name: 'formatFallback',
        value: { selectedFormat: 'DMS', detectedFormat: 'DD' }
      },
      {
        key: 'sync:submittedValue',
        area: 'sync',
        name: 'submittedValue',
        value: '40.446, -79.982',
        version: 2
      },
      {
        key: 'sync:userSettings',
        area: 'sync',
        name: 'userSettings',
        value: { precision: 6 },
        version: 1
      }
    ])
  })

  it('keeps metadata left without a value, so it can be removed', () => {
    expect(
      debugStorageEntries('local', { lastSeenVersion$: { v: 1 } })
    ).toEqual([
      {
        key: 'local:lastSeenVersion',
        area: 'local',
        name: 'lastSeenVersion',
        value: undefined,
        version: 1
      }
    ])
  })

  it('is empty for an empty storage area', () => {
    expect(debugStorageEntries('local', {})).toEqual([])
  })
})

describe('storage actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('reads sync, then local', async () => {
    storage.snapshot.mockImplementation(async (area: string) =>
      area === 'sync' ? { submittedValue: '' } : { lastSeenVersion: '2.0.0' }
    )

    expect(
      (await readDebugStorage()).map((entry) => [entry.key, entry.value])
    ).toEqual([
      ['sync:submittedValue', ''],
      ['local:lastSeenVersion', '2.0.0']
    ])
  })

  it('removes an item with its metadata', async () => {
    await removeDebugStorageEntry('local:lastSeenVersion')

    expect(storage.removeItem).toHaveBeenCalledWith('local:lastSeenVersion', {
      removeMeta: true
    })
  })

  it('clears both storage areas', async () => {
    await clearDebugStorage()

    expect(storage.clear).toHaveBeenCalledWith('sync')
    expect(storage.clear).toHaveBeenCalledWith('local')
  })
})
