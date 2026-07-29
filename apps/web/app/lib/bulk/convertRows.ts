import { buildConversionRows, parseUniversal } from '@geoswap/core'
import type { ConversionOutput } from '@geoswap/core'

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

/** The 16 abbreviations buildConversionRows emits, in its own order. */
export const allFormatAbbrs =
  'error' in formatProbe || 'interpretations' in formatProbe
    ? []
    : buildConversionRows(formatProbe).map((row) => row.abbr)

function formatsFor(output: ConversionOutput, wanted: string[]) {
  const selected = new Set(wanted)
  const formats: Record<string, string> = {}

  for (const row of buildConversionRows(output)) {
    if (selected.has(row.abbr)) formats[row.abbr] = row.value
  }

  return formats
}

function toRow(
  input: InputRow,
  output: ConversionOutput,
  interpretation: Interpretation,
  status: OutputRow['status'],
  formats: string[]
): OutputRow {
  return {
    original: input.original,
    interpretation,
    status,
    error: '',
    formats: formatsFor(output, formats),
    decimal: { lat: output.decimal.lat, lng: output.decimal.lng }
  }
}

const interpretationForOrder = (
  order: ConversionOutput['order']
): Interpretation =>
  order === 'lat,lng' ? 'yx' : order === 'lng,lat' ? 'xy' : 'n/a'

export function convertRows(
  input: ParsedInput,
  options: { order: OrderMode; formats: string[] }
): OutputRow[] {
  const rows: OutputRow[] = []

  for (const row of input.rows) {
    const result = parseUniversal(row.coordinate)

    if ('error' in result) {
      rows.push({
        original: row.original,
        interpretation: 'n/a',
        status: 'error',
        error: result.error.code,
        formats: {}
      })
      continue
    }

    if ('interpretations' in result) {
      const [latLng, lngLat] = result.interpretations

      if (options.order === 'both') {
        // Both readings are stated explicitly, so nothing is assumed.
        rows.push(toRow(row, latLng, 'yx', 'ok', options.formats))
        rows.push(toRow(row, lngLat, 'xy', 'ok', options.formats))
        continue
      }

      const chosen = options.order === 'yx' ? latLng : lngLat
      const interpretation = options.order === 'yx' ? 'yx' : 'xy'

      rows.push(
        toRow(row, chosen, interpretation, 'assumed_order', options.formats)
      )
      continue
    }

    // Unambiguous: one true reading, so both mode still emits a single row.
    rows.push(
      toRow(
        row,
        result,
        interpretationForOrder(result.order),
        'ok',
        options.formats
      )
    )
  }

  return rows
}
