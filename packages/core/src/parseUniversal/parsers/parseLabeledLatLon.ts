/**
 * Labeled latitude/longitude input, such as `lat: 40.446, lng: -79.982`,
 * `{"latitude": "40.446", "longitude": "-79.982"}` or `lat=40.446&lon=-79.982`.
 *
 * Reads the raw input, before normalization changes its quotes and separators.
 * The keys decide which value is the latitude, so labeled input is never
 * ambiguous. Its format is the format of its values (DD, DDM, DMS, or packed).
 */

import { isValidCoordinate, normalizeInput } from '../normalize'
import type { CoordinateOrder, DecimalCoordinate, ParseError } from '../types'
import {
  parseLatLonAxisValue,
  type LatLonAxisFormat
} from './parseLatLonTokenized'

type Field = 'lat' | 'lng' | 'alt'

const fieldByKey: Record<string, Field> = {
  lat: 'lat',
  latitude: 'lat',
  lng: 'lng',
  lon: 'lng',
  long: 'lng',
  longitude: 'lng',
  alt: 'alt',
  altitude: 'alt',
  elevation: 'alt'
}

// A key at the start or after a pair separator (comma, space or &), bare or
// quoted, followed by `:`, `=` or whitespace.
const keyPattern =
  /(^|[\s,;&])(["']?)(latitude|longitude|lat|lng|long|lon|altitude|alt|elevation)\2(?:\s*[:=]\s*|\s+)/gi

const altitudePattern = /^([+-]?\d+(?:\.\d+)?)(?:\s*m)?$/i

export interface LabeledLatLon {
  detectedFormat: LatLonAxisFormat
  order: CoordinateOrder
  coordinate: DecimalCoordinate
}

const invalid = (message: string): { error: ParseError } => ({
  error: { code: 'INVALID_FORMAT', message }
})

// Strip an object's braces, and quotes around the whole object.
const unwrap = (input: string): string => {
  let body = input.trim()
  const quoted = body.match(/^(["'])\s*(\{[\s\S]*\})\s*\1$/)
  if (quoted) body = quoted[2]
  const braced = body.match(/^\{([\s\S]*)\}$/)
  if (braced) body = braced[1]
  return body.trim()
}

// Drop the trailing pair separator and quotes around the value.
const cleanValue = (raw: string): string => {
  const value = raw.replace(/[\s,;&]+$/, '')
  const quoted = value.match(/^(["'])([\s\S]*)\1$/)
  // The next key fixes the end of each value, even with decimal commas.
  return (quoted ? quoted[2] : value)
    .trim()
    .replace(/^(\s*[NSEW]?\s*[+-]?\d+),(\d+\s*°?\s*[NSEWm]?)$/i, '$1.$2')
}

/**
 * Returns null when the input is not labeled. Labeled input with missing,
 * repeated, or unreadable fields is an INVALID_FORMAT error. Does not check
 * the range.
 */
const readLabeledLatLon = (
  input: string
): LabeledLatLon | { error: ParseError } | null => {
  const body = unwrap(input)
  const keys = [...body.matchAll(keyPattern)]
  if (keys.length === 0 || keys[0].index !== 0) return null

  const fields = keys.map((key, index) => ({
    field: fieldByKey[key[3].toLowerCase()],
    value: cleanValue(
      body.slice(key.index + key[0].length, keys[index + 1]?.index)
    )
  }))
  const latFields = fields.filter(({ field }) => field === 'lat')
  const lngFields = fields.filter(({ field }) => field === 'lng')
  const altFields = fields.filter(({ field }) => field === 'alt')

  if (
    latFields.length !== 1 ||
    lngFields.length !== 1 ||
    altFields.length > 1
  ) {
    return invalid(
      'Labeled coordinates need exactly one latitude and one longitude'
    )
  }

  // Keep the pair available to distinguish seconds units from south.
  const lat = parseLatLonAxisValue(
    normalizeInput(latFields[0].value, body),
    'lat'
  )
  const lng = parseLatLonAxisValue(
    normalizeInput(lngFields[0].value, body),
    'lng'
  )

  if (!lat || !lng) {
    return invalid('Could not read the labeled latitude and longitude values')
  }
  if (lat.format !== lng.format) {
    return invalid('Labeled latitude and longitude must use the same format')
  }

  let altitude: number | undefined
  if (altFields.length > 0) {
    const altitudeMatch = altFields[0].value.match(altitudePattern)
    if (!altitudeMatch) {
      return invalid('Could not read the labeled altitude value')
    }
    altitude = parseFloat(altitudeMatch[1])
  }

  return {
    detectedFormat: lat.format,
    order:
      fields.indexOf(latFields[0]) < fields.indexOf(lngFields[0])
        ? 'lat,lng'
        : 'lng,lat',
    coordinate: { lat: lat.value, lng: lng.value, altitude }
  }
}

/**
 * Format of labeled input: the format of its values, or Unknown when its
 * fields can't be read. Returns null when the input is not labeled.
 */
export function detectLabeledLatLonFormat(
  input: string
): LatLonAxisFormat | 'Unknown' | null {
  const labeled = readLabeledLatLon(input)
  if (!labeled) return null
  return 'error' in labeled ? 'Unknown' : labeled.detectedFormat
}

/**
 * Parse labeled input. Returns null when the input is not labeled.
 */
export function parseLabeledLatLon(
  input: string
): LabeledLatLon | { error: ParseError } | null {
  const labeled = readLabeledLatLon(input)
  if (!labeled || 'error' in labeled) return labeled

  const { lat, lng } = labeled.coordinate
  if (!isValidCoordinate(lat, lng)) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
      }
    }
  }

  return labeled
}
