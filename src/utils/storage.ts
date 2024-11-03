import { type Storage as StorageType } from '@plasmohq/storage'

const extRuntime = chrome || browser
const debugFlag =
  process.env.PLASMO_TAG !== 'prod' && process.env.PLASMO_PUBLIC_DEBUG_STORAGE

export const watchKeyChanges = (
  storageInstance: StorageType,
  keys: string[]
) => {
  if (!debugFlag) return
  const watchers = keys.reduce((acc, key) => {
    acc[key] = (change) => {
      console.table(key, change)
    }
    return acc
  }, {})

  storageInstance.watch(watchers)
}

export const watchStorageChanges = () => {
  if (!debugFlag) return
  extRuntime.storage.onChanged.addListener((changes, areaName) => {
    console.log(`Changes in ${areaName} to:`, changes)
  })
}
