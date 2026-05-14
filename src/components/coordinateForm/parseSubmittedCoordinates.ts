import { parseUniversal } from '@/utils/parseUniversal'
import type {
  CoordinateFormat,
  ParseResult
} from '@/utils/parseUniversal/types'
import { getEffectivePrecision, type UserSettings } from '@/utils/settings'

interface SubmittedFormatFallback {
  selectedFormat: CoordinateFormat
  detectedFormat: CoordinateFormat
}

interface ParseSubmittedCoordinatesResult {
  parseResult: ParseResult
  fallbackInfo?: SubmittedFormatFallback
}

const buildParseOptions = (
  settings: UserSettings,
  selectedFormat?: CoordinateFormat
) => {
  const precision = getEffectivePrecision(settings)

  return {
    decimal: precision.decimal,
    ddm: precision.ddm,
    dms: precision.dms,
    geohash: precision.geohash,
    maidenhead: precision.maidenhead,
    mgrs: precision.mgrs,
    padDecimals: settings.padDecimals,
    preserveAltitude: settings.preserveAltitude,
    utm: precision.utm,
    overrideFormat:
      selectedFormat && selectedFormat !== 'Unknown'
        ? selectedFormat
        : undefined
  }
}

export const parseSubmittedCoordinates = (
  input: string,
  selectedFormat: CoordinateFormat,
  settings: UserSettings
): ParseSubmittedCoordinatesResult => {
  let parseResult = parseUniversal(
    input,
    buildParseOptions(settings, selectedFormat)
  )

  if ('error' in parseResult && selectedFormat !== 'Unknown') {
    const autoDetectResult = parseUniversal(input, buildParseOptions(settings))

    if (!('error' in autoDetectResult)) {
      return {
        parseResult: autoDetectResult,
        fallbackInfo: {
          selectedFormat,
          detectedFormat: autoDetectResult.detectedFormat
        }
      }
    }
  }

  return { parseResult }
}
