// What the debug drawer shows: every key the extension has in browser
// storage, read straight from the storage areas so new items show up without
// being listed here.
import { storage, type StorageItemKey } from '#imports'

export const debugStorageAreas = ['sync', 'local'] as const

export type DebugStorageArea = (typeof debugStorageAreas)[number]

export type DebugStorageEntry = {
  key: StorageItemKey
  area: DebugStorageArea
  name: string
  value: unknown
  // The item's schema version, from the metadata WXT keeps beside it.
  version?: number
}

// WXT keeps an item's metadata (its schema version) under the item's key
// plus "$".
const metaSuffix = '$'

// One entry per item in a storage area's snapshot, sorted by name, with the
// metadata folded into its item. Metadata left without a value still gets an
// entry, so it can be removed too.
export const debugStorageEntries = (
  area: DebugStorageArea,
  snapshot: Record<string, unknown>
): DebugStorageEntry[] => {
  const names = new Set(
    Object.keys(snapshot).map((name) =>
      name.endsWith(metaSuffix) ? name.slice(0, -metaSuffix.length) : name
    )
  )

  return [...names].sort().map((name) => {
    const meta = snapshot[name + metaSuffix]
    const version =
      meta && typeof meta === 'object' && 'v' in meta ? meta.v : undefined

    return {
      key: `${area}:${name}`,
      area,
      name,
      value: snapshot[name],
      ...(typeof version === 'number' && { version })
    }
  })
}

export const readDebugStorage = async () =>
  (
    await Promise.all(
      debugStorageAreas.map(async (area) =>
        debugStorageEntries(area, await storage.snapshot(area))
      )
    )
  ).flat()

// Removes an item and its metadata, as if it had never been set.
export const removeDebugStorageEntry = (key: StorageItemKey) =>
  storage.removeItem(key, { removeMeta: true })

export const clearDebugStorage = async () => {
  await Promise.all(debugStorageAreas.map((area) => storage.clear(area)))
}
