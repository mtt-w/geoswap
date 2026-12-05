import { formatNumberPrecision } from './formatNumber'
import { parseUniversal } from './parseUniversal'
import type {
  AxisOrder,
  ConversionOutput,
  CoordinateFormat,
  ParseResult,
  PrecisionOptions
} from './parseUniversal/types'

export const coordinateFormatLabels: Record<CoordinateFormat, string> = {
  DD: 'Decimal Degrees',
  DDM: 'Deg Dec Min',
  DMS: 'Deg Min Sec',
  DDM_PACKED: 'Packed DDM',
  DMS_PACKED: 'Packed DMS',
  UTM: 'UTM',
  MGRS: 'MGRS',
  USNG: 'USNG',
  Maidenhead: 'Maidenhead',
  ECEF: 'ECEF',
  Geohash: 'Geohash',
  PlusCode: 'Plus Code',
  GARS: 'GARS',
  GEOREF: 'GEOREF',
  GeoJSON: 'GeoJSON',
  WKT: 'WKT',
  Unknown: 'Unknown'
}

export const coordinateFormatOptions = (
  Object.keys(coordinateFormatLabels) as CoordinateFormat[]
)
  .filter((format) => format !== 'Unknown')
  .map((format) => ({ label: coordinateFormatLabels[format], value: format }))

export interface ConversionRow {
  label: string
  abbr: string
  value: string
}

export interface BuildConversionRowsOptions {
  decimalPrecision?: number
  ecefPrecision?: number
  padDecimals?: boolean
}

export const buildConversionRows = (
  output: ConversionOutput,
  options: BuildConversionRowsOptions = {}
): ConversionRow[] => {
  const {
    decimalPrecision = 6,
    ecefPrecision = 2,
    padDecimals = false
  } = options
  const lat = formatNumberPrecision(
    output.decimal.lat,
    decimalPrecision,
    padDecimals
  )
  const lng = formatNumberPrecision(
    output.decimal.lng,
    decimalPrecision,
    padDecimals
  )
  const altitude = output.decimal.altitude
  const withAltitude = (value: string) =>
    altitude === undefined ? value : `${value}, ${altitude}`
  const ecef = [output.ecef.x, output.ecef.y, output.ecef.z]
    .map((axis) => formatNumberPrecision(axis, ecefPrecision, padDecimals))
    .join(', ')

  return [
    {
      label: 'Decimal Degrees',
      abbr: 'DD',
      value: withAltitude(`${lat}, ${lng}`)
    },
    {
      label: 'Deg Min Sec',
      abbr: 'DMS',
      value: `${output.dms.lat}, ${output.dms.lng}`
    },
    {
      label: 'Deg Dec Min',
      abbr: 'DDM',
      value: `${output.ddm.lat}, ${output.ddm.lng}`
    },
    // Polar points hold UPS in the UTM row: its zone is a letter, not a number.
    {
      label: /^[ABYZ] /.test(output.utm) ? 'UPS' : 'UTM',
      abbr: 'UTM',
      value: output.utm
    },
    { label: 'MGRS', abbr: 'MGRS', value: output.mgrs },
    { label: 'USNG', abbr: 'USNG', value: output.usng },
    { label: 'Plus Code', abbr: 'PLUS', value: output.plusCode },
    { label: 'ECEF', abbr: 'ECEF', value: ecef },
    { label: 'Maidenhead', abbr: 'GRID', value: output.maidenhead },
    { label: 'Geohash', abbr: 'GEO', value: output.geohash },
    { label: 'GARS', abbr: 'GARS', value: output.gars },
    { label: 'GEOREF', abbr: 'GEOREF', value: output.georef },
    { label: 'Packed DDM', abbr: 'PDDM', value: output.packedDdm },
    { label: 'Packed DMS', abbr: 'PDMS', value: output.packedDms },
    { label: 'WKT', abbr: 'WKT', value: output.wkt },
    { label: 'GeoJSON', abbr: 'JSON', value: JSON.stringify(output.geojson) }
  ]
}

export interface SubmittedFormatFallback {
  selectedFormat: CoordinateFormat
  detectedFormat: CoordinateFormat
}

export interface ParseSubmittedResult {
  parseResult: ParseResult
  fallbackInfo?: SubmittedFormatFallback
}

const buildSubmittedOptions = (
  selectedFormat: CoordinateFormat,
  options?: PrecisionOptions
) => ({
  ...options,
  overrideFormat: selectedFormat !== 'Unknown' ? selectedFormat : undefined
})

export const parseWithFormatFallback = (
  input: string,
  selectedFormat: CoordinateFormat,
  options?: PrecisionOptions
): ParseSubmittedResult => {
  const parseResult = parseUniversal(
    input,
    buildSubmittedOptions(selectedFormat, options)
  )

  if ('error' in parseResult && selectedFormat !== 'Unknown') {
    const autoDetectResult = parseUniversal(input, options)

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

export const axisForOrder = (
  order: ConversionOutput['order']
): AxisOrder | undefined =>
  order === 'lng,lat' ? 'xy' : order === 'lat,lng' ? 'yx' : undefined
