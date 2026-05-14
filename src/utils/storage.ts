import { storage } from '#imports'
import { browser } from 'wxt/browser'

import type { ParseResult } from './parseUniversal/types'
import { defaultUserSettings, type UserSettings } from './settings'

const debugFlag = import.meta.env.DEV && import.meta.env.WXT_DEBUG_STORAGE

export const storeSubmittedValue = storage.defineItem<string>(
  'sync:submittedValue',
  { fallback: '', version: 2 }
)

export const storeSubmitted = storage.defineItem<ParseResult | undefined>(
  'sync:submitted',
  { version: 2 }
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
