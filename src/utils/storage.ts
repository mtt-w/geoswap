import { browser } from 'wxt/browser'
import { storage } from 'wxt/storage'

import { ValidationResult } from './validateCoordinates'

const debugFlag = import.meta.env.DEV && import.meta.env.WXT_DEBUG_STORAGE

export const storeSubmittedValue = storage.defineItem<string>(
  'sync:submittedValue',
  {
    fallback: '',
    version: 1
  }
)

export const storeSubmitted = storage.defineItem<ValidationResult>(
  'sync:submitted',
  {
    version: 1
  }
)

export const storeSupabase = storage.defineItem<ValidationResult>(
  'sync:supabase',
  {
    version: 1
  }
)
