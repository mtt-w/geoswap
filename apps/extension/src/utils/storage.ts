import type { ParseResult } from '@geoswap/core'
import { storage } from '#imports'

import { migrateSubmittedResult } from './migrateSubmittedResult'
import { defaultUserSettings, type UserSettings } from './settings'

export const storeSubmittedValue = storage.defineItem<string>(
  'sync:submittedValue',
  { fallback: '', version: 2 }
)

export const storeSubmitted = storage.defineItem<ParseResult | undefined>(
  'sync:submitted',
  {
    version: 3,
    migrations: {
      3: migrateSubmittedResult
    }
  }
)

export const storeFormatFallback = storage.defineItem<
  | {
      selectedFormat: string
      detectedFormat: string
    }
  | undefined
>('sync:formatFallback', { version: 1 })

export const storeSelectedFormat = storage.defineItem<string>(
  'sync:selectedFormat',
  { fallback: 'Unknown', version: 1 }
)

export const storeUserSettings = storage.defineItem<UserSettings>(
  'sync:userSettings',
  { fallback: defaultUserSettings, version: 1 }
)
