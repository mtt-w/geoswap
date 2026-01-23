/**
 * Parse USNG (U.S. National Grid) format
 * Supports: 17T NE 89138 47781 (spaced MGRS format)
 */

import { normalizeInput, removeWhitespace } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'
import { parseMGRS } from './parseMGRS'

export function parseUSNG(
  input: string
): DecimalCoordinate | { error: ParseError } {
  // USNG is functionally identical to MGRS, just formatted with spaces
  // Convert to compact format and use MGRS parser
  const normalized = normalizeInput(input)
  const compact = removeWhitespace(normalized)

  return parseMGRS(compact)
}
