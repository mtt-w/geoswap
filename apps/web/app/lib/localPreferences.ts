import { useSyncExternalStore } from 'react'
import {
  defaultCoordinatePreferences,
  normalizeCoordinatePreferences,
  type CoordinatePreferences,
  type CoordinatePreferencesInput
} from '@geoswap/ui/preferences'

export const localPreferencesKey = 'geoswap:preferences'

const listeners = new Set<() => void>()
let cached: { raw: string | null; value: CoordinatePreferences } | undefined

const storageArea = (): Storage | null => {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const readRaw = (): string | null => {
  const storage = storageArea()
  if (!storage) return null
  try {
    return storage.getItem(localPreferencesKey)
  } catch {
    return null
  }
}

const writeRaw = (raw: string): boolean => {
  const storage = storageArea()
  if (!storage) return false
  try {
    storage.setItem(localPreferencesKey, raw)
    return true
  } catch {
    return false
  }
}

const removeRaw = (): boolean => {
  const storage = storageArea()
  if (!storage) return false
  try {
    storage.removeItem(localPreferencesKey)
    return true
  } catch {
    return false
  }
}

const notifyListeners = () => {
  for (const listener of listeners) {
    listener()
  }
}

export function readStoredPreferences(
  raw: string | null
): CoordinatePreferences {
  if (!raw) return defaultCoordinatePreferences

  try {
    return normalizeCoordinatePreferences(
      JSON.parse(raw) as CoordinatePreferencesInput
    )
  } catch {
    return defaultCoordinatePreferences
  }
}

export function getLocalPreferencesSnapshot(): CoordinatePreferences {
  if (typeof window === 'undefined') return defaultCoordinatePreferences

  const raw = readRaw()
  if (cached && cached.raw === raw) return cached.value

  const value = readStoredPreferences(raw)
  cached = { raw, value }
  return value
}

export const getLocalPreferencesServerSnapshot = (): CoordinatePreferences =>
  defaultCoordinatePreferences

export function saveLocalPreferences(
  next: Partial<CoordinatePreferences>
): CoordinatePreferences {
  const current = getLocalPreferencesSnapshot()
  const updated = normalizeCoordinatePreferences({ ...current, ...next })
  const raw = JSON.stringify(updated)
  const persisted = writeRaw(raw)

  cached = { raw: persisted ? raw : readRaw(), value: updated }
  notifyListeners()
  return updated
}

export function resetLocalPreferences(): CoordinatePreferences {
  const removed = removeRaw()

  cached = {
    raw: removed ? null : readRaw(),
    value: defaultCoordinatePreferences
  }
  notifyListeners()
  return defaultCoordinatePreferences
}

export function subscribeLocalPreferences(listener: () => void): () => void {
  listeners.add(listener)

  const onStorage = (event: StorageEvent) => {
    if (
      event.storageArea === storageArea() &&
      (event.key === localPreferencesKey || event.key === null)
    ) {
      cached = undefined
      listener()
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage)
  }

  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage)
    }
  }
}

export function useLocalPreferences() {
  const preferences = useSyncExternalStore(
    subscribeLocalPreferences,
    getLocalPreferencesSnapshot,
    getLocalPreferencesServerSnapshot
  )

  return {
    preferences,
    save: saveLocalPreferences,
    reset: resetLocalPreferences
  }
}
