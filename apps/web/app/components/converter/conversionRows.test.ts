import { parseUniversal } from '@geoswap/core'
import { describe, expect, it } from 'vitest'

import { buildConverterResultRows } from './conversionRows'

const parseSingle = (input: string) => {
  const result = parseUniversal(input)
  if ('error' in result || 'interpretations' in result) {
    throw new Error('Expected a single parse result')
  }
  return result
}

describe('converter result rows', () => {
  it('matches the extension output order', () => {
    const rows = buildConverterResultRows(
      parseSingle('39.9526 N, 75.1652 W'),
      'yx'
    )

    expect(rows.map((row) => row.label)).toEqual([
      'Latitude, Longitude',
      'Deg Dec Min (DDM)',
      'Deg Min Sec (DMS)',
      'Packed DDM',
      'Packed DMS',
      'UTM',
      'MGRS',
      'USNG',
      'Maidenhead',
      'Geohash',
      'Plus Code',
      'GARS',
      'GEOREF',
      'ECEF',
      'GeoJSON',
      'WKT'
    ])
  })

  it('shows axis badges only for rows that have meaningful axis order', () => {
    const rows = buildConverterResultRows(
      parseSingle('39.9526 N, 75.1652 W'),
      'yx'
    )
    const badgesByLabel = new Map(rows.map((row) => [row.label, row.badge]))

    expect(badgesByLabel.get('Latitude, Longitude')).toBe('Y, X')
    expect(badgesByLabel.get('Deg Min Sec (DMS)')).toBe('Y, X')
    expect(badgesByLabel.get('Deg Dec Min (DDM)')).toBe('Y, X')
    expect(badgesByLabel.get('Packed DDM')).toBe('Y, X')
    expect(badgesByLabel.get('Packed DMS')).toBe('Y, X')
    expect(badgesByLabel.get('ECEF')).toBe('X, Y, Z')

    expect(badgesByLabel.get('UTM')).toBeUndefined()
    expect(badgesByLabel.get('MGRS')).toBeUndefined()
    expect(badgesByLabel.get('USNG')).toBeUndefined()
    expect(badgesByLabel.get('Plus Code')).toBeUndefined()
    expect(badgesByLabel.get('GeoJSON')).toBeUndefined()
    expect(badgesByLabel.get('WKT')).toBeUndefined()
  })

  it('flips coordinate-axis rows between latitude-first and longitude-first', () => {
    const output = parseSingle('39.9526 N, 75.1652 W')
    const yxRows = buildConverterResultRows(output, 'yx')
    const xyRows = buildConverterResultRows(output, 'xy')

    expect(yxRows[0]).toMatchObject({
      label: 'Latitude, Longitude',
      badge: 'Y, X',
      value: '39.9526, -75.1652'
    })
    expect(xyRows[0]).toMatchObject({
      label: 'Longitude, Latitude',
      badge: 'X, Y',
      value: '-75.1652, 39.9526'
    })

    expect(yxRows.find((row) => row.label === 'UTM')?.value).toBe(
      xyRows.find((row) => row.label === 'UTM')?.value
    )
  })
})

describe('converter result row display', () => {
  it('formats decimal and ECEF values with the given display', () => {
    const rows = buildConverterResultRows(parseSingle('40.5 N, 79.5 W'), 'xy', {
      decimal: 3,
      ecef: 1,
      padDecimals: true
    })

    expect(rows[0].value).toBe('-79.500, 40.500')
    expect(rows.find((row) => row.label === 'ECEF')?.value).toMatch(
      /^-?\d+\.\d, -?\d+\.\d, -?\d+\.\d$/
    )
  })
})
