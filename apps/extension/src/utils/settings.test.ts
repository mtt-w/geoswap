import { describe, expect, it } from 'vitest'

import {
  basicPrecisionPresets,
  createOutputFormatSettings,
  defaultUserSettings,
  getEffectivePrecision,
  normalizeUserSettings,
  outputFormatOptions
} from './settings'

describe('settings', () => {
  it('returns defaults for missing settings', () => {
    expect(normalizeUserSettings(null)).toEqual(defaultUserSettings)
  })

  it('merges partial settings with default output formats', () => {
    const settings = normalizeUserSettings({
      decimalPrecision: 3,
      coordinateOrder: 'xy',
      outputFormats: {
        ddm: false
      },
      padDecimals: true,
      preserveAltitude: false,
      showDebugTools: false,
      enableProMode: false
    })

    expect(settings.advancedPrecision.decimal).toBe(3)
    expect(settings.coordinateOrder).toBe('xy')
    expect(settings.outputFormats.ddm).toBe(false)
    expect(settings.outputFormats.dms).toBe(true)
    expect(settings.padDecimals).toBe(true)
    expect(settings.preserveAltitude).toBe(false)
    expect(settings.showDebugTools).toBe(false)
    expect(settings.enableProMode).toBe(false)
    expect(Object.keys(settings.outputFormats).sort()).toEqual(
      outputFormatOptions.map(({ key }) => key).sort()
    )
  })

  it('defaults dev mode settings when stored values are invalid', () => {
    expect(
      normalizeUserSettings({
        showDebugTools: 'nope' as unknown as boolean,
        enableProMode: 'nope' as unknown as boolean
      })
    ).toMatchObject({
      showDebugTools: defaultUserSettings.showDebugTools,
      enableProMode: defaultUserSettings.enableProMode
    })
  })

  it('creates output format settings for every supported format', () => {
    expect(createOutputFormatSettings(false)).toEqual(
      Object.fromEntries(outputFormatOptions.map(({ key }) => [key, false]))
    )
    expect(createOutputFormatSettings(true)).toEqual(
      Object.fromEntries(outputFormatOptions.map(({ key }) => [key, true]))
    )
  })

  it('clamps advanced precision values to their supported ranges', () => {
    expect(
      normalizeUserSettings({
        advancedPrecision: {
          decimal: -2,
          geohash: 18,
          plusCode: 9,
          maidenhead: 13,
          mgrs: 9
        }
      }).advancedPrecision
    ).toMatchObject({
      decimal: 0,
      geohash: 15,
      plusCode: 10,
      maidenhead: 14,
      mgrs: 10
    })

    expect(
      normalizeUserSettings({
        advancedPrecision: {
          maidenhead: 3
        }
      }).advancedPrecision.maidenhead
    ).toBe(4)
  })

  it('uses basic precision presets when basic mode is selected', () => {
    const settings = normalizeUserSettings({
      precisionMode: 'basic',
      basicPrecision: 'high',
      advancedPrecision: { decimal: 2 }
    })

    expect(getEffectivePrecision(settings).decimal).toBe(7)
    expect(getEffectivePrecision(settings).utm).toBe(2)
  })

  it('keeps basic precision presets roughly aligned by distance', () => {
    expect(basicPrecisionPresets.low).toEqual({
      decimal: 3,
      dms: 0,
      ddm: 1,
      utm: 0,
      mgrs: 6,
      maidenhead: 8,
      geohash: 7,
      plusCode: 8,
      ecef: 0,
      projected: 0
    })
    expect(basicPrecisionPresets.medium).toEqual({
      decimal: 5,
      dms: 1,
      ddm: 3,
      utm: 0,
      mgrs: 10,
      maidenhead: 12,
      geohash: 10,
      plusCode: 12,
      ecef: 0,
      projected: 0
    })
    expect(basicPrecisionPresets.high).toEqual({
      decimal: 7,
      dms: 3,
      ddm: 5,
      utm: 2,
      mgrs: 10,
      maidenhead: 14,
      geohash: 12,
      plusCode: 15,
      ecef: 2,
      projected: 2
    })
  })

  it('uses advanced precision values when advanced mode is selected', () => {
    const settings = normalizeUserSettings({
      precisionMode: 'advanced',
      advancedPrecision: { decimal: 4.4 }
    })

    expect(getEffectivePrecision(settings).decimal).toBe(4)
  })

  it('maps legacy decimal precision into advanced decimal precision', () => {
    expect(
      normalizeUserSettings({ decimalPrecision: 18 }).advancedPrecision.decimal
    ).toBe(15)
    expect(
      normalizeUserSettings({ decimalPrecision: -2 }).advancedPrecision.decimal
    ).toBe(0)
    expect(
      normalizeUserSettings({ decimalPrecision: 4.4 }).advancedPrecision.decimal
    ).toBe(4)
  })
})
