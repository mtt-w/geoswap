import { describe, expect, it } from 'vitest'

import {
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
          maidenhead: 13,
          mgrs: 9
        }
      }).advancedPrecision
    ).toMatchObject({
      decimal: 0,
      geohash: 15,
      maidenhead: 12,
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
