/**
 * Unicode normalization and input cleanup utilities
 */

import type { ParseError } from './types'

/**
 * Unicode variants for degree, minute, and second symbols
 */
const DEGREE_SYMBOLS = ['°', '˚', 'ᵒ', 'º', '^', '~', '*']
const MINUTE_SYMBOLS = ["'", '′', '\u2019', 'ʹ', '´']
const SECOND_SYMBOLS = ['"', '″', 'ʺ', '¨']

/**
 * Common coordinate separators that should be normalized to a standard separator
 * Includes: comma, semicolon, pipe, slash, backslash, underscore, and multiple spaces
 */
const COORDINATE_SEPARATORS = /[,;|/\\_:]+|\s{2,}/g

// Keep captures separate until the coordinate boundaries are known. In
// "31,5; 29,5, 100m" only the first two commas are decimal marks.
const angle = String.raw`(?:[NSEW] ?)?[+-]?\d{1,3}(?:[.,]\d+)?(?: ?°)?(?: ?[NSEW])?`
const separator = String.raw`(?: ?[;|/\\_:,] ?| |(?=[NSEW][+-]?\d))`
const altitudeValue = String.raw`[+-]?\d+(?:[.,]\d+)?(?: ?[a-z]+)?`
const decimalPair = new RegExp(
  String.raw`^(${angle})(${separator})(${angle})(?:${separator}(${altitudeValue}))?$`,
  'i'
)

function normalizeDecimalCommas(input: string): string | null {
  if (!/\d,\d/.test(input)) return input

  const pair = input
    .trim()
    .replace(/^(?:coordinates?|location)\s*:\s*/i, '')
    .replace(/\([a-z .]+\)$/i, '')
    .trim()
    .replace(/^[([{<"']|[)\]}>"'!]$/g, '')
    .trim()
    .replace(/\s+/g, ' ')

  // A consistent three-field comma list is the existing DD + altitude
  // syntax, even without spaces or a trailing unit (40,-74,250).
  const commaTriple =
    /^(?:[+-]?\d{1,3}(?:\.\d+)? ?, ?){2}[+-]?\d+(?:\.\d+)? ?m?$/i
  if (commaTriple.test(pair)) return input

  // In "40 26,79 58" both sides already have degrees and minutes.
  const parts = pair.split(',')
  if (
    parts.length === 2 &&
    parts.every((part) => /^[+-]?\d{1,3} \d{1,2}(?:\.\d+)?$/.test(part))
  ) {
    return input
  }

  const match = pair.match(decimalPair)
  if (!match) return input
  const [, first, delimiter, second, altitude] = match
  const explicit = /[;|/\\_:]/.test(delimiter)
  const directed = /[NS]/i.test(pair) && /[EW]/i.test(pair)
  if (explicit || directed || (first.includes('°') && second.includes('°'))) {
    return [first, second, altitude]
      .filter(Boolean)
      .join(' ')
      .replaceAll(',', '.')
  }

  // A comma between the axes is fine. A comma *inside* either number
  // without clear axis boundaries could silently create DDM or altitude.
  if (first.includes(',') || second.includes(',') || altitude?.includes(',')) {
    return null
  }
  return input
}

// Detection and submission must agree even when the form supplies a DD
// override for an unknown format.
export function normalizeCoordinateInput(
  input: string
): string | { error: ParseError } {
  const pair = normalizeDecimalCommas(input)
  if (pair === null) {
    return {
      error: {
        code: 'AMBIGUOUS_FORMAT',
        message:
          'Use a semicolon between coordinates with decimal commas, e.g. 31,1342; 29,9794.'
      }
    }
  }

  const normalized = normalizeInput(pair)
  // With numeric components, a suffix like "ft" must not be folded into
  // a Geohash or discarded as if the value were in metres. Single letters
  // can also be hemispheres or UTM bands.
  const unit = normalized.match(
    /^(?:[+-]?\d+(?:\.\d+)? ){2,6}[+-]?\d+(?:\.\d+)? ?([a-z]{2,})$/i
  )?.[1]
  if (unit && !/^met(?:er|re)s?$/i.test(unit)) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Use metres for altitude, e.g. 40, -74, 250m.'
      }
    }
  }
  return normalized
}

/**
 * Normalize coordinate separators to a standard format
 * Converts various separators (,|/_) and multiple spaces to a single space
 * Preserves single spaces between coordinate components
 */
export function normalizeSeparators(input: string): string {
  if (!input) return ''

  // Replace all coordinate separators with a single space
  let normalized = input.replace(COORDINATE_SEPARATORS, ' ')

  // Clean up any resulting multiple spaces
  normalized = normalized.replace(/\s+/g, ' ').trim()

  return normalized
}

/**
 * Normalize Unicode characters and clean up input
 * Applies NFKC normalization and replaces symbol variants
 */
export function normalizeInput(input: string, labeledPair?: string): string {
  if (!input) return ''

  let normalized = input

  // Replace all degree symbol variants with standard ° BEFORE normalization
  // This is important because some Unicode variants don't normalize correctly
  DEGREE_SYMBOLS.forEach((symbol) => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), '°')
  })

  // Replace all minute symbol variants with standard '
  MINUTE_SYMBOLS.forEach((symbol) => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), "'")
  })

  // Replace all second symbol variants with standard "
  SECOND_SYMBOLS.forEach((symbol) => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), '"')
  })

  // Apply NFKC normalization to handle copy-paste artifacts
  normalized = normalized.normalize('NFKC')

  // Two matching d/m/s suffixes mark units. A lone "s" paired with
  // an east/west suffix is a hemisphere, as in 31d08m03s 29d58m45e.
  const angleWithSuffix =
    /(\d{1,3})\s*d\s*(\d{1,2})\s*m\s*(\d{1,2}(?:\.\d+)?)\s*([NSEW])/gi
  const angles = (labeledPair ?? normalized).match(angleWithSuffix)
  if (angles?.length === 2 && angles.every((value) => value.endsWith('s'))) {
    normalized = normalized.replace(angleWithSuffix, '$1°$2\'$3"')
  }
  // A hemisphere following the unit disambiguates it too. A direction
  // attached to the next value, as in "03s E29d", belongs to that value.
  normalized = normalized.replace(
    /(\d{1,3})\s*[d°]\s*(\d{1,2})\s*[m']\s*(\d{1,2}(?:\.\d+)?)\s*s(?=[NSEW]|\s+[NSEW](?![+-]?\d))/gi,
    '$1°$2\'$3"'
  )

  // A single labeled axis requires explicit unit symbols. Leave a
  // remaining hemisphere on the angle when converting d and m.
  if (labeledPair) {
    normalized = normalized.replace(angleWithSuffix, '$1°$2\'$3"$4')
  }

  // Normalize "deg"/"d" degree markers to the degree symbol
  normalized = normalized.replace(/(\d)\s*deg\b/gi, '$1°')
  normalized = normalized.replace(/(\d)\s*d\b/gi, '$1°')

  // Skip separator normalization for structured formats (JSON, WKT)
  // These formats have their own delimiters that shouldn't be modified
  const isStructuredFormat =
    /^\s*\{\s*["}]/.test(normalized) ||
    normalized.trim().toUpperCase().startsWith('POINT')

  if (!isStructuredFormat) {
    // A spaced dash separates two values. An attached minus is a sign.
    normalized = normalized.replace(/(\d)\s+[-–—]\s+(?=[+-]?\d)/g, '$1 ')
    normalized = normalizeSeparators(normalized)
  }

  // Trim whitespace
  normalized = normalized.trim()

  return normalized
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Create a regex character class from symbol arrays
 * Returns a string like [°˚ᵒº^~*] that can be used in regex patterns
 */
export function createSymbolPattern(symbols: string[]): string {
  return '[' + symbols.map(escapeRegex).join('') + ']'
}

/**
 * Get regex pattern that matches any degree symbol
 */
export function getDegreePattern(): string {
  return createSymbolPattern(DEGREE_SYMBOLS)
}

/**
 * Get regex pattern that matches any minute symbol
 */
export function getMinutePattern(): string {
  return createSymbolPattern(MINUTE_SYMBOLS)
}

/**
 * Get regex pattern that matches any second symbol
 */
export function getSecondPattern(): string {
  return createSymbolPattern(SECOND_SYMBOLS)
}

/**
 * Remove all whitespace from a string
 */
export function removeWhitespace(input: string): string {
  return input.replace(/\s+/g, '')
}

/**
 * Normalize whitespace to single spaces
 */
export function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim()
}

/**
 * Check if a value is within valid latitude range
 */
export function isValidLatitude(lat: number): boolean {
  return lat >= -90 && lat <= 90
}

/**
 * Check if a value is within valid longitude range
 */
export function isValidLongitude(lng: number): boolean {
  return lng >= -180 && lng <= 180
}

/**
 * Check if both lat and lng are valid
 */
export function isValidCoordinate(lat: number, lng: number): boolean {
  return isValidLatitude(lat) && isValidLongitude(lng)
}
