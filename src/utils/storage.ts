import { storage } from '#imports'
import { browser } from 'wxt/browser'

import type { ParseResult } from './parseUniversal/types'

const debugFlag = import.meta.env.DEV && import.meta.env.WXT_DEBUG_STORAGE

export const storeSubmittedValue = storage.defineItem<string>(
  'sync:submittedValue',
  { fallback: '', version: 2 }
)

export const storeSubmitted = storage.defineItem<ParseResult | undefined>(
  'sync:submitted',
  { version: 2 }
)
