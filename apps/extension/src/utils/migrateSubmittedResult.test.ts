import { parseUniversal } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

import { migrateSubmittedResult } from './migrateSubmittedResult'

const legacyResult = {
  isValid: true,
  message: 'Valid coordinates found.',
  coordinates: {
    latLng: { latitude: 31.1342, longitude: 29.9794 },
    lngLat: { latitude: 29.9794, longitude: 31.1342 }
  },
  elevation: null,
  submittedTrim: '31.1342, 29.9794',
  submittedRaw: '31.1342, 29.9794'
}

describe('migrateSubmittedResult', () => {
  it('reparses a legacy validation result into the current result shape', () => {
    const result = migrateSubmittedResult(legacyResult)

    expect('error' in result).toBe(false)
    expect('interpretations' in result).toBe(true)
  })

  it('reparses a JSON-encoded legacy validation result', () => {
    const result = migrateSubmittedResult(JSON.stringify(legacyResult))

    expect('error' in result).toBe(false)
    expect('interpretations' in result).toBe(true)
  })

  it('preserves a result that already uses the current shape', () => {
    const currentResult = parseUniversal('31.1342, 29.9794')

    expect(migrateSubmittedResult(currentResult)).toBe(currentResult)
  })

  it('turns an invalid legacy value into a structured error', () => {
    expect(migrateSubmittedResult('{not valid json')).toEqual({
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Stored coordinates are from an older version. Please submit them again.'
      }
    })
  })
})
