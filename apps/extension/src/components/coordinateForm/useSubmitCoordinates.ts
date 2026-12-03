import { useStorage } from '@/hooks/useStorage'
import { normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import type { CoordinateFormat } from '@geoswap/core'
import { storage } from '#imports'
import { useNavigate } from 'react-router'

import { parseSubmittedCoordinates } from './parseSubmittedCoordinates'

// Parses a submitted coordinate and stores the input, the format, and the
// result, which the converter then shows without parsing again. Used by the
// top bar's form, the examples, and the map's point picker.
export const useSubmitCoordinates = () => {
  const navigate = useNavigate()
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)

  return async (value: string, format: CoordinateFormat) => {
    const input = value.trim()
    const { parseResult, fallbackInfo } = parseSubmittedCoordinates(
      input,
      format,
      settings
    )

    // One write, so the converter goes straight from the old result to the
    // new one: never through the empty state, and never with the new input
    // beside the old result, which would send the map to the wrong place.
    // Errors are stored too: the readings card explains them.
    await storage.setItems([
      { item: storeSubmittedValue, value: input },
      { item: storeSelectedFormat, value: format },
      // null clears it; storage drops undefined values.
      { item: storeFormatFallback, value: fallbackInfo ?? null },
      { item: storeSubmitted, value: parseResult }
    ])

    navigate('/')
  }
}
