/**
 * Unicode normalization and input cleanup utilities
 */

/**
 * Unicode variants for degree, minute, and second symbols
 */
const DEGREE_SYMBOLS = ['°', '˚', 'ᵒ', 'º', '^', '~', '*']
const MINUTE_SYMBOLS = ["'", '′', '\u2019', 'ʹ']
const SECOND_SYMBOLS = ['"', '″', 'ʺ', '¨']

/**
 * Normalize Unicode characters and clean up input
 * Applies NFKC normalization and replaces symbol variants
 */
export function normalizeInput(input: string): string {
  if (!input) return ''
  
  let normalized = input
  
  // Replace all degree symbol variants with standard ° BEFORE normalization
  // This is important because some Unicode variants don't normalize correctly
  DEGREE_SYMBOLS.forEach(symbol => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), '°')
  })
  
  // Replace all minute symbol variants with standard '
  MINUTE_SYMBOLS.forEach(symbol => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), "'")
  })
  
  // Replace all second symbol variants with standard "
  SECOND_SYMBOLS.forEach(symbol => {
    normalized = normalized.replace(new RegExp(escapeRegex(symbol), 'g'), '"')
  })
  
  // Apply NFKC normalization to handle copy-paste artifacts
  normalized = normalized.normalize('NFKC')
  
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
