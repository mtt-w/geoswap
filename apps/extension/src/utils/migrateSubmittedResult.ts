import { parseUniversal } from '@geoswap/core'
import type { ParseResult } from '@geoswap/core'

const migrationError = (message?: string): ParseResult => ({
  error: {
    code: 'INVALID_FORMAT',
    message:
      message ||
      'Stored coordinates are from an older version. Please submit them again.'
  }
})

const parseStoredJson = (value: unknown): unknown => {
  if (typeof value !== 'string') return value

  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isCurrentParseResult = (value: unknown): value is ParseResult => {
  if (!isRecord(value)) return false

  if ('error' in value) {
    return isRecord(value.error) && typeof value.error.message === 'string'
  }

  if (typeof value.detectedFormat !== 'string') return false

  return Array.isArray(value.interpretations) || isRecord(value.decimal)
}

export const migrateSubmittedResult = (oldValue: unknown): ParseResult => {
  const value = parseStoredJson(oldValue)

  if (isCurrentParseResult(value)) return value
  if (!isRecord(value)) return migrationError()

  const submittedInput =
    typeof value.submittedRaw === 'string'
      ? value.submittedRaw
      : typeof value.submittedTrim === 'string'
        ? value.submittedTrim
        : undefined

  if (submittedInput) return parseUniversal(submittedInput)

  return migrationError(
    typeof value.message === 'string' ? value.message : undefined
  )
}
