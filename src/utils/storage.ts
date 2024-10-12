import { Storage, type Storage as StorageType } from '@plasmohq/storage'

const extRuntime = chrome || browser
const debug =
  process.env.PLASMO_TAG !== 'prod' && process.env.PLASMO_PUBLIC_DEBUG_STORAGE

export const storageLocal = new Storage({
  area: 'local'
})

export const watchKeyChanges = (
  storageInstance: StorageType,
  keys: string[]
) => {
  if (!debug) return
  const watchers = keys.reduce((acc, key) => {
    acc[key] = (change) => {
      console.log(`Key: ${key}`, change)
    }
    return acc
  }, {})

  storageInstance.watch(watchers)
}

export const watchStorageChanges = () => {
  if (!debug) return
  extRuntime.storage.onChanged.addListener((changes, areaName) => {
    console.log(`Changes in ${areaName} to:`, changes)
  })
}
