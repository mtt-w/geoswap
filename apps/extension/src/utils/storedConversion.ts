import type { ParseResult, SubmittedFormatFallback } from '@geoswap/core'
import { convertedInputFrom, type ConvertedInput } from '@geoswap/ui/converter'

// Nothing converted yet: the converter shows its examples.
export const nothingSubmitted: ConvertedInput = {
  input: '',
  readings: [],
  note: '',
  fallback: null
}

// The converter's result from what the last submit stored. It never parses:
// the stored parse result is shown as it is.
export const storedConversion = (
  submitted: ParseResult | null | undefined,
  input: string | null,
  fallbackInfo?: { selectedFormat: string; detectedFormat: string } | null
): ConvertedInput =>
  submitted
    ? convertedInputFrom(input ?? '', {
        parseResult: submitted,
        fallbackInfo: (fallbackInfo ?? undefined) as
          | SubmittedFormatFallback
          | undefined
      })
    : nothingSubmitted
