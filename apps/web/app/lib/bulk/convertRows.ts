import {
  basicPrecisionPresets,
  buildConversionRows,
  parseUniversal,
  UTM_UNSUPPORTED_VALUE
} from '@geoswap/core'
import type {
  BasicPrecisionLevel,
  BasicPrecisionPreset,
  ConversionOutput
} from '@geoswap/core'

import {
  coordinateOutputOrders,
  formatColumnKey,
  formatToken,
  isOrderedPairFormat,
  type CoordinateOutputOrder,
  type FormatErrorMode
} from './constants'
import type {
  InputRow,
  Interpretation,
  OrderMode,
  OutputRow,
  ParsedInput
} from './types'

// Derived from a real parse rather than a hand-written literal, so the list
// cannot drift from what buildConversionRows actually emits. Latitude 51.5 with
// longitude 120.5 is unambiguous: the swapped reading needs a latitude of 120.5,
// which is out of range, so the parser returns a single ConversionOutput.
const formatProbe = parseUniversal('51.5, 120.5')

const fullFormatLabels: Record<string, string> = {
  DD: 'Decimal Degrees',
  DMS: 'Degrees Minutes Seconds',
  DDM: 'Degrees Decimal Minutes',
  UTM: 'Universal Transverse Mercator',
  MGRS: 'Military Grid Reference System',
  USNG: 'United States National Grid',
  PLUS: 'Plus Code',
  ECEF: 'Earth-Centered, Earth-Fixed',
  GRID: 'Maidenhead Locator',
  GEO: 'Geohash',
  GARS: 'Global Area Reference System',
  GEOREF: 'World Geographic Reference System',
  PDDM: 'Packed Degrees Decimal Minutes',
  PDMS: 'Packed Degrees Minutes Seconds',
  WKT: 'Well-Known Text',
  JSON: 'GeoJSON'
}

/** The formats buildConversionRows emits, in its own order. */
export const allFormatOptions =
  'error' in formatProbe || 'interpretations' in formatProbe
    ? []
    : buildConversionRows(formatProbe).map(({ abbr, label }) => ({
        label: fullFormatLabels[abbr] ?? label,
        value: abbr
      }))

export const allFormatAbbrs = allFormatOptions.map(({ value }) => value)

const reverseCommaSeparatedPair = (value: string) => {
  const [latitude, longitude, ...rest] = value.split(', ')
  return [longitude, latitude, ...rest].join(', ')
}

const reversePackedPair = (value: string) => {
  const match = value.match(/^(.+[NS])(.+[EW])$/)
  return match ? `${match[2]}${match[1]}` : value
}

const valueForOutputOrder = (
  format: string,
  value: string,
  outputOrder: CoordinateOutputOrder
) => {
  if (outputOrder === 'yx') return value

  return format === 'PDDM' || format === 'PDMS'
    ? reversePackedPair(value)
    : reverseCommaSeparatedPair(value)
}

type FormattingOptions = BasicPrecisionPreset & {
  formatErrors: FormatErrorMode
  padDecimals: boolean
}

// Polar points have no UTM, MGRS, or USNG; the cell says so, or stays empty.
const formatCell = (value: string, formatErrors: FormatErrorMode) =>
  formatErrors === 'blank' && value === UTM_UNSUPPORTED_VALUE ? '' : value

function formatsFor(
  output: ConversionOutput,
  wanted: string[],
  formatting: FormattingOptions
) {
  const selected = new Set(wanted)
  const formats: Record<string, string> = {}

  for (const row of buildConversionRows(output, {
    decimalPrecision: formatting.decimal,
    ecefPrecision: formatting.ecef,
    padDecimals: formatting.padDecimals
  })) {
    if (isOrderedPairFormat(row.abbr)) {
      for (const outputOrder of coordinateOutputOrders) {
        if (!selected.has(formatToken(row.abbr, outputOrder))) continue

        formats[formatColumnKey(row.abbr, outputOrder)] = valueForOutputOrder(
          row.abbr,
          row.value,
          outputOrder
        )
      }
    } else if (selected.has(row.abbr)) {
      formats[formatColumnKey(row.abbr)] = formatCell(
        row.value,
        formatting.formatErrors
      )
    }
  }

  return formats
}

function toRow(
  input: InputRow,
  output: ConversionOutput,
  interpretation: Interpretation,
  formats: string[],
  formatting: FormattingOptions
): OutputRow {
  return {
    original: input.original,
    interpretation,
    status: 'ok',
    error: '',
    formats: formatsFor(output, formats, formatting),
    decimal: {
      lat: output.decimal.lat,
      lng: output.decimal.lng,
      ...(output.decimal.altitude === undefined
        ? {}
        : { altitude: output.decimal.altitude })
    }
  }
}

const interpretationForOrder = (
  order: ConversionOutput['order']
): Interpretation =>
  order === 'lat,lng' ? 'yx' : order === 'lng,lat' ? 'xy' : 'n/a'

const interpretationLabel = (interpretation: Exclude<Interpretation, 'n/a'>) =>
  interpretation === 'yx' ? 'Y,X' : 'X,Y'

const numericPair = (coordinate: string): [number, number] | null => {
  const number = '([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))'
  const match = coordinate
    .trim()
    .match(
      new RegExp(
        `^${number}[,\\s|/\\\\_]+${number}(?:[,\\s|/\\\\_]+${number}(?:\\s*m)?)?$`,
        'i'
      )
    )

  return match ? [Number(match[1]), Number(match[2])] : null
}

const invalidInterpretationMessage = (
  coordinate: string,
  interpretation: Exclude<Interpretation, 'n/a'>,
  fallback: string
) => {
  const pair = numericPair(coordinate)
  const label = interpretationLabel(interpretation)

  if (pair) {
    const lat = interpretation === 'yx' ? pair[0] : pair[1]
    const lng = interpretation === 'yx' ? pair[1] : pair[0]

    if (lat < -90 || lat > 90) {
      return `${label} interpretation is invalid: latitude ${lat} is outside the valid range of -90 to 90.`
    }

    if (lng < -180 || lng > 180) {
      return `${label} interpretation is invalid: longitude ${lng} is outside the valid range of -180 to 180.`
    }
  }

  return `${label} interpretation is invalid: ${fallback}`
}

function toErrorRow(
  input: InputRow,
  interpretation: Interpretation,
  error: string
): OutputRow {
  return {
    original: input.original,
    interpretation,
    status: 'error',
    error,
    formats: {}
  }
}

export function convertRows(
  input: ParsedInput,
  options: {
    order: OrderMode
    formats: string[]
    precision: BasicPrecisionLevel
    padDecimals: boolean
    formatErrors?: FormatErrorMode
  }
): OutputRow[] {
  const rows: OutputRow[] = []
  const formatting: FormattingOptions = {
    ...basicPrecisionPresets[options.precision],
    padDecimals: options.padDecimals,
    formatErrors: options.formatErrors ?? 'reason'
  }

  for (const row of input.rows) {
    if (row.inputError) {
      rows.push(
        toErrorRow(row, row.fixedInterpretation ?? 'n/a', row.inputError)
      )
      continue
    }

    const result = parseUniversal(row.coordinate, formatting)

    if ('error' in result) {
      if (options.order === 'both' && !row.fixedInterpretation) {
        rows.push(
          toErrorRow(
            row,
            'yx',
            invalidInterpretationMessage(
              row.coordinate,
              'yx',
              result.error.message
            )
          ),
          toErrorRow(
            row,
            'xy',
            invalidInterpretationMessage(
              row.coordinate,
              'xy',
              result.error.message
            )
          )
        )
      } else {
        const interpretation =
          row.fixedInterpretation ??
          (options.order === 'both' ? 'n/a' : options.order)
        rows.push(toErrorRow(row, interpretation, result.error.message))
      }
      continue
    }

    if ('interpretations' in result) {
      const [latLng, lngLat] = result.interpretations

      if (options.order === 'both') {
        // Both readings are stated explicitly, so nothing is assumed.
        rows.push(toRow(row, latLng, 'yx', options.formats, formatting))
        rows.push(toRow(row, lngLat, 'xy', options.formats, formatting))
        continue
      }

      const chosen = options.order === 'yx' ? latLng : lngLat
      const interpretation = options.order === 'yx' ? 'yx' : 'xy'

      rows.push(toRow(row, chosen, interpretation, options.formats, formatting))
      continue
    }

    const interpretation =
      row.fixedInterpretation ?? interpretationForOrder(result.order)

    if (
      options.order === 'both' &&
      !row.fixedInterpretation &&
      interpretation !== 'n/a'
    ) {
      const invalidInterpretation = interpretation === 'yx' ? 'xy' : 'yx'
      const invalidRow = toErrorRow(
        row,
        invalidInterpretation,
        invalidInterpretationMessage(
          row.coordinate,
          invalidInterpretation,
          `the coordinate is only valid in ${interpretationLabel(interpretation)} order.`
        )
      )
      const validRow = toRow(
        row,
        result,
        interpretation,
        options.formats,
        formatting
      )

      rows.push(
        ...(interpretation === 'yx'
          ? [validRow, invalidRow]
          : [invalidRow, validRow])
      )
      continue
    }

    rows.push(toRow(row, result, interpretation, options.formats, formatting))
  }

  return rows
}
