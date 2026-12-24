/**
 * Unicode normalization and input cleanup utilities
 */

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

// Resolve decimal punctuation before separator normalization erases it.
// A tight comma can be a decimal mark or a separator. A bare two-number
// pair still uses the comma as its separator, as in "12,22".
export function normalizeDecimalCommas(input: string): string | null {
  if (!/\d,\d/.test(input)) return input

  const pair = input
    .trim()
    .replace(/^(?:coordinates?|location)\s*:\s*/i, '')
    .replace(/\([a-z ]+\)$/i, '')
    .trim()
    .replace(/^[([{<"']|[)\]}>"'!]$/g, '')
    .trim()
  const parts = pair.split(/[;|/\\_:]/).map((part) => part.trim())
  const angle = /^[NSEW]?\s*[+-]?\d{1,3}(?:[.,]\d+)?\s*°?\s*[NSEW]?$/i
  if (
    (parts.length === 2 ||
      (parts.length === 3 && /^[+-]?\d+(?:[.,]\d+)?\s*m?$/i.test(parts[2]))) &&
    angle.test(parts[0]) &&
    angle.test(parts[1])
  ) {
    return pair.replace(/(\d),(\d)/g, '$1.$2')
  }

  // Avoid silently manufacturing altitude or DDM from decimal-comma input.
  if (
    /^[+-]?\d{1,3}(?:,\d+)?(?:\s*,\s*|\s+)[+-]?\d{1,3}(?:,\d+)?$/.test(pair) &&
    pair.split(/[\s,]+/).length > 2
  ) {
    return null
  }
  return input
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
export function normalizeInput(input: string): string {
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

  // In d/m/s notation lowercase s marks seconds. With an explicit
  // hemisphere, also accept uppercase S and mixed unit symbols.
  normalized = normalized.replace(
    /(\d{1,3})\s*[dD]\s*(\d{1,2})\s*[mM]\s*(\d{1,2}(?:\.\d+)?)\s*s/g,
    '$1°$2\'$3"'
  )
  normalized = normalized.replace(
    /(\d{1,3})\s*[d°]\s*(\d{1,2})\s*[m']\s*(\d{1,2}(?:\.\d+)?)\s*s(?=\s*[NSEW])/gi,
    '$1°$2\'$3"'
  )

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
