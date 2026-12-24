import { parseSubmittedCoordinates } from '@/components/coordinateForm/parseSubmittedCoordinates'
import { defaultUserSettings } from '@/utils/settings'
import { parseUniversal, parseWithFormatFallback } from 'geoswap'
import { describe, expect, it } from 'vitest'

import { nothingSubmitted, storedConversion } from './storedConversion'

describe('storedConversion', () => {
  it('shows the examples when nothing is stored', () => {
    expect(storedConversion(undefined, '')).toBe(nothingSubmitted)
    expect(storedConversion(null, null)).toBe(nothingSubmitted)
  })

  it('shows both readings of a stored ambiguous result', () => {
    const result = storedConversion(
      parseUniversal('31.1342, 29.9794'),
      ' 31.1342, 29.9794 '
    )

    expect(result.input).toBe('31.1342, 29.9794')
    expect(result.readings.map((reading) => reading.order)).toEqual([
      'Lat, Lng',
      'Lng, Lat'
    ])
  })

  it('stores both UTM conventions on submit and restores them without the input', () => {
    const submitted = parseSubmittedCoordinates(
      '11S 300891 3719717',
      'UTM',
      defaultUserSettings
    )
    const stored = JSON.parse(JSON.stringify(submitted.parseResult))
    const result = storedConversion(stored, null)
    expect(result.readings).toMatchObject([
      { utmConvention: 'Hemisphere S', lat: -56.62435 },
      { utmConvention: 'Band S (north)', lat: 33.59862 }
    ])
  })

  it('shows the stored result as it is, without parsing the input again', () => {
    const stored = parseUniversal('29.9794 N, 31.1342 E')
    const result = storedConversion(stored, 'not a coordinate')

    expect(result.readings).toHaveLength(1)
    expect(result.readings[0].output).toBe(stored)
  })

  it('explains a stored error', () => {
    const stored = parseUniversal('95.5, 200')
    const result = storedConversion(stored, '95.5, 200')

    expect(result.readings).toEqual([])
    expect('error' in stored && result.note).toBe(
      'error' in stored && stored.error.message
    )
  })

  it('warns about a stored format fallback', () => {
    const { parseResult, fallbackInfo } = parseWithFormatFallback(
      '36R UU 19994 17967',
      'DD'
    )
    const result = storedConversion(
      parseResult,
      '36R UU 19994 17967',
      fallbackInfo
    )

    expect(fallbackInfo).toBeDefined()
    expect(result.fallback).toMatch(/^Couldn't read this as /)
  })
})
