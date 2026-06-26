import { getEffectivePrecision, type UserSettings } from '@/utils/settings'
import { parseWithFormatFallback } from '@geoswap/core'
import type {
  CoordinateFormat,
  ParseResult,
  SubmittedFormatFallback
} from '@geoswap/core'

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
    plusCode: precision.plusCode,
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
): ParseSubmittedCoordinatesResult =>
  parseWithFormatFallback(input, selectedFormat, buildParseOptions(settings))
