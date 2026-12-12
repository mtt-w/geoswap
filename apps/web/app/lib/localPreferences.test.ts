import { defaultCoordinatePreferences } from '@geoswap/ui/preferences'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getLocalPreferencesServerSnapshot,
  getLocalPreferencesSnapshot,
  localPreferencesKey,
  readStoredPreferences,
  resetLocalPreferences,
  saveLocalPreferences,
  subscribeLocalPreferences
} from './localPreferences'

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>()

  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => [...store.keys()][index] ?? null,
    removeItem: (key) => {
      store.delete(key)
    },
    setItem: (key, value) => {
      store.set(key, value)
    }
  }
}

describe('localPreferences', () => {
  let localStorageMock: Storage
  let listeners: Map<string, Set<(event: Event) => void>>

  beforeEach(() => {
    localStorageMock = createMemoryStorage()
    listeners = new Map()
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      addEventListener: (type: string, fn: (event: Event) => void) => {
        const set = listeners.get(type) ?? new Set()
        set.add(fn)
        listeners.set(type, set)
      },
      removeEventListener: (type: string, fn: (event: Event) => void) => {
        listeners.get(type)?.delete(fn)
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('always returns default preferences for the SSR snapshot', () => {
    saveLocalPreferences({ coordinateOrder: 'xy', padDecimals: true })

    expect(getLocalPreferencesServerSnapshot()).toEqual(
      defaultCoordinatePreferences
    )
  })

  it('normalizes stored JSON and falls back cleanly on corrupt input', () => {
    expect(readStoredPreferences(null)).toEqual(defaultCoordinatePreferences)
    expect(readStoredPreferences('{bad json')).toEqual(
      defaultCoordinatePreferences
    )

    const partial = readStoredPreferences(
      JSON.stringify({
        coordinateOrder: 'xy',
        basicPrecision: 'high',
        projections: [27700, 999999999, 27700],
        extraIgnored: true
      })
    )

    expect(partial.coordinateOrder).toBe('xy')
    expect(partial.basicPrecision).toBe('high')
    expect(partial.projections).toEqual([27700])
    expect(partial.padDecimals).toBe(defaultCoordinatePreferences.padDecimals)
  })

  it('returns a referentially stable snapshot when storage has not changed', () => {
    saveLocalPreferences({ coordinateOrder: 'xy' })

    const first = getLocalPreferencesSnapshot()
    const second = getLocalPreferencesSnapshot()

    expect(first).toBe(second)
    expect(first.coordinateOrder).toBe('xy')
  })

  it('saves, notifies subscribers, and resets to defaults', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeLocalPreferences(listener)

    const saved = saveLocalPreferences({
      basicPrecision: 'low',
      padDecimals: true,
      projections: [27700]
    })

    expect(saved.basicPrecision).toBe('low')
    expect(saved.padDecimals).toBe(true)
    expect(saved.projections).toEqual([27700])
    expect(localStorageMock.getItem(localPreferencesKey)).toBe(
      JSON.stringify(saved)
    )
    expect(listener).toHaveBeenCalledTimes(1)

    const reset = resetLocalPreferences()

    expect(reset).toEqual(defaultCoordinatePreferences)
    expect(localStorageMock.getItem(localPreferencesKey)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    saveLocalPreferences({ coordinateOrder: 'xy' })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('invalidates cached snapshot on cross-tab storage events', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeLocalPreferences(listener)

    expect(getLocalPreferencesSnapshot().coordinateOrder).toBe('yx')

    localStorageMock.setItem(
      localPreferencesKey,
      JSON.stringify({ coordinateOrder: 'xy' })
    )
    for (const fn of listeners.get('storage') ?? []) {
      fn({
        storageArea: localStorageMock,
        key: localPreferencesKey
      } as unknown as Event)
    }

    expect(listener).toHaveBeenCalledTimes(1)
    expect(getLocalPreferencesSnapshot().coordinateOrder).toBe('xy')
    unsubscribe()
  })
})
