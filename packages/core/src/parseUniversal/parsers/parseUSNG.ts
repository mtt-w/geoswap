/**
 * Parse USNG (U.S. National Grid) format
 * Supports: 17T NE 89138 47781 (spaced MGRS format)
 */

import type { DecimalCoordinate, ParseError } from '../types'
import { parseMGRS } from './parseMGRS'

export function parseUSNG(
  input: string
): DecimalCoordinate | { error: ParseError } {
  // USNG is functionally identical to MGRS, just formatted with spaces.
  // Pass the spaced input through so the MGRS parser can reject a trailing
  // altitude before it compacts whitespace.
  return parseMGRS(input)
}
