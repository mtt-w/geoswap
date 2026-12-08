import { describe, expect, it } from 'vitest'

import { basicPrecisionPresets } from './precision'
import {
  defaultCoordinatePreferences,
  effectiveLocationDetail,
  normalizeCoordinatePreferences,
  outputFormatOptions,
  preferenceParseOptions,
  type CoordinatePreferencesInput
} from './preferences'

const untrusted = (value: unknown) => value as CoordinatePreferencesInput

describe('normalizeCoordinatePreferences', () => {
  it('returns the defaults for missing preferences', () => {
    expect(normalizeCoordinatePreferences(null)).toEqual(
      defaultCoordinatePreferences
    )
    expect(normalizeCoordinatePreferences(undefined)).toEqual(
      defaultCoordinatePreferences
    )
  })

  it('falls back to the defaults for values that are not objects', () => {
    for (const value of ['yx', 42, true, [], ['xy']]) {
      expect(normalizeCoordinatePreferences(untrusted(value))).toEqual(
        defaultCoordinatePreferences
      )
    }
  })

  it('ignores invalid fields and keeps the valid ones', () => {
    const preferences = normalizeCoordinatePreferences(
      untrusted({
        coordinateOrder: 'zz',
        precisionMode: 'expert',
        basicPrecision: 'ultra',
        padDecimals: 'yes',
        preserveAltitude: false,
        outputFormats: { ddm: false, utm: 'no', bogus: true },
        advancedPrecision: { decimal: '4', geohash: 8 }
      })
    )

    expect(preferences.coordinateOrder).toBe('yx')
    expect(preferences.precisionMode).toBe('basic')
    expect(preferences.basicPrecision).toBe('medium')
    expect(preferences.padDecimals).toBe(false)
    expect(preferences.preserveAltitude).toBe(false)
    expect(preferences.outputFormats.ddm).toBe(false)
    expect(preferences.outputFormats.utm).toBe(true)
    expect(preferences.outputFormats).not.toHaveProperty('bogus')
    expect(preferences.advancedPrecision.decimal).toBe(
      defaultCoordinatePreferences.advancedPrecision.decimal
    )
    expect(preferences.advancedPrecision.geohash).toBe(8)
  })

  it('treats non-object nested values as missing', () => {
    const preferences = normalizeCoordinatePreferences(
      untrusted({ outputFormats: 'all', advancedPrecision: [3] })
    )

    expect(preferences.outputFormats).toEqual(
      defaultCoordinatePreferences.outputFormats
    )
    expect(preferences.advancedPrecision).toEqual(
      defaultCoordinatePreferences.advancedPrecision
    )
  })

  it('keeps one switch per output format', () => {
    expect(
      Object.keys(normalizeCoordinatePreferences(null).outputFormats).sort()
    ).toEqual(outputFormatOptions.map(({ key }) => key).sort())
  })

  it('keeps known projections once each, in the order they were added', () => {
    expect(
      normalizeCoordinatePreferences({ projections: [27700, 3857] }).projections
    ).toEqual([27700, 3857])
    expect(
      normalizeCoordinatePreferences(
        untrusted({ projections: [3857, '27700', 99999, 3857, null, 2263.5] })
      ).projections
    ).toEqual([3857])
  })

  it('treats projections that are not a list as none', () => {
    for (const projections of ['27700', 27700, { 0: 27700 }, null]) {
      expect(
        normalizeCoordinatePreferences(untrusted({ projections })).projections
      ).toEqual([])
    }
  })
})

describe('locationDetail', () => {
  it('defaults to Medium', () => {
    expect(normalizeCoordinatePreferences(null).locationDetail).toBe('medium')
  })

  it('keeps Low and Medium', () => {
    expect(
      normalizeCoordinatePreferences({ locationDetail: 'low' }).locationDetail
    ).toBe('low')
    expect(
      normalizeCoordinatePreferences({ locationDetail: 'medium' })
        .locationDetail
    ).toBe('medium')
  })

  it('reads High as Medium until it ships, and anything else as Medium', () => {
    for (const locationDetail of ['high', 'street', 3, null]) {
      expect(
        normalizeCoordinatePreferences(untrusted({ locationDetail }))
          .locationDetail
      ).toBe('medium')
    }
  })

  it('looks up at Low for free accounts, whatever the setting', () => {
    for (const setting of ['low', 'medium', 'high'] as const) {
      expect(effectiveLocationDetail(setting, { pro: false })).toBe('low')
    }
  })

  it('looks up at the setting for Pro, at most Medium', () => {
    expect(effectiveLocationDetail('low', { pro: true })).toBe('low')
    expect(effectiveLocationDetail('medium', { pro: true })).toBe('medium')
    expect(effectiveLocationDetail('high', { pro: true })).toBe('medium')
  })
})

describe('preferenceParseOptions', () => {
  it('uses the basic preset in basic mode', () => {
    const preferences = normalizeCoordinatePreferences({
      basicPrecision: 'high',
      padDecimals: true,
      preserveAltitude: false
    })

    const { projected: _projected, ...parsePreset } = basicPrecisionPresets.high

    expect(preferenceParseOptions(preferences)).toEqual({
      ...parsePreset,
      padDecimals: true,
      preserveAltitude: false
    })
  })

  it('leaves projected precision to the display', () => {
    const preferences = normalizeCoordinatePreferences({
      precisionMode: 'advanced',
      advancedPrecision: { projected: 3 }
    })

    expect(preferences.advancedPrecision.projected).toBe(3)
    expect(preferenceParseOptions(preferences)).not.toHaveProperty('projected')
  })

  it('uses the per-format values in advanced mode', () => {
    const preferences = normalizeCoordinatePreferences({
      precisionMode: 'advanced',
      advancedPrecision: { decimal: 2, mgrs: 4 }
    })

    expect(preferenceParseOptions(preferences)).toMatchObject({
      decimal: 2,
      mgrs: 4,
      preserveAltitude: true
    })
  })
})
