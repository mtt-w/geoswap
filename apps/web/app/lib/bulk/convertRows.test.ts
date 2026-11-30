import { describe, expect, it } from 'vitest'

import { allFormatAbbrs, allFormatOptions, convertRows } from './convertRows'
import { parseInput } from './parseInput'
import type { ParsedInput } from './types'

const input = (...coordinates: string[]): ParsedInput => ({
  headers: ['name', 'location'],
  rows: coordinates.map((coordinate, index) => ({
    original: { name: `row-${index}`, location: coordinate },
    coordinate
  }))
})

// A bare decimal pair where both readings are in range — order is ambiguous.
const ambiguous = '29.9792 31.1342'
// MGRS has no order concept at all.
const unambiguous = '36R UU 17190 15540'
const ddBoth = ['DD_YX', 'DD_XY']
const mediumFormatting = {
  precision: 'medium' as const,
  padDecimals: false
}

describe('convertRows', () => {
  it('marks a selected ambiguous interpretation ok and honours the yx choice', () => {
    const [row] = convertRows(input(ambiguous), {
      ...mediumFormatting,
      order: 'yx',
      formats: ddBoth
    })

    expect(row.status).toBe('ok')
    expect(row.interpretation).toBe('yx')
    expect(row.decimal?.lat).toBeCloseTo(29.9792, 4)
    expect(row.decimal?.lng).toBeCloseTo(31.1342, 4)
  })

  it('flips the reading for the xy choice', () => {
    const [row] = convertRows(input(ambiguous), {
      ...mediumFormatting,
      order: 'xy',
      formats: ddBoth
    })

    expect(row.interpretation).toBe('xy')
    expect(row.decimal?.lat).toBeCloseTo(31.1342, 4)
    expect(row.decimal?.lng).toBeCloseTo(29.9792, 4)
  })

  it('emits both readings in both mode, each marked ok', () => {
    const rows = convertRows(input(ambiguous), {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.interpretation)).toEqual(['yx', 'xy'])
    expect(rows.every((row) => row.status === 'ok')).toBe(true)
  })

  it('keeps fixed-format coordinates to one n/a row in both mode', () => {
    const rows = convertRows(input(unambiguous), {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('ok')
    expect(rows[0].interpretation).toBe('n/a')
  })

  it.each([
    ['POINT(31.1342 29.9792)', 'xy'],
    ['{"type":"Point","coordinates":[31.1342,29.9792]}', 'xy'],
    ['29.9792 N 31.1342 E', 'yx']
  ])('reports both requested attempts for %s', (coordinate, validOrder) => {
    const rows = convertRows(input(coordinate), {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.interpretation)).toEqual(['yx', 'xy'])
    expect(rows.find((row) => row.interpretation === validOrder)?.status).toBe(
      'ok'
    )
    expect(rows.find((row) => row.interpretation !== validOrder)).toMatchObject(
      {
        status: 'error',
        formats: {}
      }
    )
  })

  it('emits the valid and invalid interpretations for an unambiguous pair in both mode', () => {
    const rows = convertRows(input('120 45'), {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(2)
    expect(
      rows.map(({ interpretation, status }) => ({
        interpretation,
        status
      }))
    ).toEqual([
      { interpretation: 'yx', status: 'error' },
      { interpretation: 'xy', status: 'ok' }
    ])
    expect(rows[0].error).toBe(
      'Y,X interpretation is invalid: latitude 120 is outside the valid range of -90 to 90.'
    )
  })

  it('emits two detailed error rows when neither pair interpretation is valid', () => {
    const rows = convertRows(input('200 100'), {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.interpretation)).toEqual(['yx', 'xy'])
    expect(rows.every((row) => row.status === 'error')).toBe(true)
    expect(rows[0].error).toContain('latitude 200')
    expect(rows[1].error).toContain('latitude 100')
  })

  it('records a failed row without dropping it or its columns', () => {
    const rows = convertRows(input('not-a-coordinate'), {
      ...mediumFormatting,
      order: 'yx',
      formats: ddBoth
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('error')
    expect(rows[0].error).toBe('Format not detected')
    expect(rows[0].original.name).toBe('row-0')
    expect(rows[0].formats).toEqual({})
    expect(rows[0].decimal).toBeUndefined()
  })

  it('surfaces a separate-column mapping error without reparsing the row', () => {
    const parsed: ParsedInput = {
      headers: ['latitude', 'longitude'],
      rows: [
        {
          original: { latitude: 'north', longitude: '31.1342' },
          coordinate: '',
          inputError:
            'Latitude column "latitude" must contain a decimal number.',
          fixedInterpretation: 'n/a'
        }
      ]
    }

    const [row] = convertRows(parsed, {
      ...mediumFormatting,
      order: 'both',
      formats: ddBoth
    })

    expect(row).toMatchObject({
      status: 'error',
      interpretation: 'n/a',
      error: 'Latitude column "latitude" must contain a decimal number.'
    })
  })

  it('returns only the requested formats', () => {
    const [row] = convertRows(input(ambiguous), {
      ...mediumFormatting,
      order: 'yx',
      formats: ['MGRS', ...ddBoth]
    })

    expect(Object.keys(row.formats).sort()).toEqual(['DD:xy', 'DD:yx', 'MGRS'])
  })

  it('generates either or both output orders for all ordered pair formats', () => {
    const [both] = convertRows(input('40.446 -79.982 250'), {
      ...mediumFormatting,
      order: 'yx',
      formats: [
        'DD_YX',
        'DD_XY',
        'DMS_YX',
        'DMS_XY',
        'DDM_YX',
        'DDM_XY',
        'PDDM_YX',
        'PDDM_XY',
        'PDMS_YX',
        'PDMS_XY',
        'UTM'
      ]
    })
    const [longitudeFirst] = convertRows(input('40.446 -79.982 250'), {
      ...mediumFormatting,
      order: 'yx',
      formats: ['DD_XY', 'DMS_XY', 'DDM_XY', 'PDDM_XY', 'PDMS_XY', 'UTM']
    })

    expect(both.formats['DD:yx']).toBe('40.446, -79.982, 250')
    expect(both.formats['DD:xy']).toBe('-79.982, 40.446, 250')
    expect(both.formats['DMS:yx']).toMatch(/^40.+N, 79.+W$/)
    expect(both.formats['DMS:xy']).toMatch(/^79.+W, 40.+N$/)
    expect(both.formats['DDM:yx']).toMatch(/^40.+N, 79.+W$/)
    expect(both.formats['DDM:xy']).toMatch(/^79.+W, 40.+N$/)
    expect(both.formats['PDDM:yx']).toMatch(/^40.+N079.+W$/)
    expect(both.formats['PDDM:xy']).toMatch(/^079.+W40.+N$/)
    expect(both.formats['PDMS:yx']).toMatch(/^40.+N079.+W$/)
    expect(both.formats['PDMS:xy']).toMatch(/^079.+W40.+N$/)
    expect(both.formats.UTM).toBeTruthy()
    expect(Object.keys(longitudeFirst.formats).sort()).toEqual([
      'DD:xy',
      'DDM:xy',
      'DMS:xy',
      'PDDM:xy',
      'PDMS:xy',
      'UTM'
    ])
  })

  it('applies shared precision presets and decimal padding to every format', () => {
    const formats = [
      'DD_YX',
      'DDM_YX',
      'DMS_YX',
      'PDDM_YX',
      'PDMS_YX',
      'UTM',
      'MGRS',
      'USNG',
      'GRID',
      'GEO',
      'PLUS',
      'ECEF'
    ]
    const [low] = convertRows(input('40.4 -79.9'), {
      order: 'yx',
      formats,
      precision: 'low',
      padDecimals: true
    })
    const [high] = convertRows(input('40.4 -79.9'), {
      order: 'yx',
      formats,
      precision: 'high',
      padDecimals: true
    })

    expect(low.formats['DD:yx']).toBe('40.400, -79.900')
    expect(high.formats['DD:yx']).toBe('40.4000000, -79.9000000')
    expect(low.formats.MGRS.length).toBeLessThan(high.formats.MGRS.length)
    expect(low.formats.GEO.length).toBe(7)
    expect(high.formats.GEO.length).toBe(12)
    expect(low.formats.UTM).not.toContain('.')
    expect(high.formats.UTM).toMatch(/\.\d{2}/)
    expect(low.formats.ECEF).not.toContain('.')
    expect(high.formats.ECEF).toMatch(/\.\d{2}/)
  })

  it('exposes all 16 format abbreviations', () => {
    expect(allFormatAbbrs).toHaveLength(16)
    expect(allFormatAbbrs).toContain('DD')
    expect(allFormatAbbrs).toContain('JSON')
  })

  it('exposes full, human-readable format labels', () => {
    expect(allFormatOptions.find(({ value }) => value === 'DMS')?.label).toBe(
      'Degrees Minutes Seconds'
    )
    expect(allFormatOptions.find(({ value }) => value === 'UTM')?.label).toBe(
      'Universal Transverse Mercator'
    )
  })

  it('keeps one output row per input row when nothing is ambiguous', () => {
    const rows = convertRows(input(unambiguous, unambiguous), {
      ...mediumFormatting,
      order: 'yx',
      formats: ddBoth
    })

    expect(rows).toHaveLength(2)
  })

  it('keeps GeoJSON geometry in its standardized X,Y order', () => {
    const parsed = parseInput(
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
            properties: { name: 'Giza' }
          }
        ]
      }),
      { fileType: 'geojson' }
    )

    const rows = convertRows(parsed, {
      ...mediumFormatting,
      // File-level order does not apply to GeoJSON geometry.
      order: 'both',
      formats: ddBoth
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('ok')
    expect(rows[0].interpretation).toBe('xy')
    expect(rows[0].decimal).toEqual({ lat: 29.9792, lng: 31.1342 })
  })

  it('carries altitude into the output row', () => {
    const parsed = parseInput(
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [31.1342, 29.9792, 250] },
            properties: { name: 'Giza' }
          }
        ]
      }),
      { fileType: 'geojson' }
    )

    const [row] = convertRows(parsed, {
      ...mediumFormatting,
      order: 'yx',
      formats: ddBoth
    })

    expect(row.decimal).toEqual({ lat: 29.9792, lng: 31.1342, altitude: 250 })
  })

  it('says why a polar point has no UTM, or leaves the cell empty', () => {
    const polar = { ...mediumFormatting, order: 'yx' as const }
    const formats = ['UTM', 'MGRS', 'USNG', 'GEO']
    const [reason] = convertRows(input('85.5, 10'), { ...polar, formats })
    const [blank] = convertRows(input('85.5, 10'), {
      ...polar,
      formats,
      formatErrors: 'blank'
    })

    expect(reason.status).toBe('ok')
    expect(reason.formats.UTM).toBe('Not supported (outside UTM limits)')
    expect(reason.formats.MGRS).toBe(reason.formats.UTM)
    expect(blank.formats).toMatchObject({ UTM: '', MGRS: '', USNG: '' })
    expect(blank.formats.GEO).toBe(reason.formats.GEO)
    expect(blank.formats.GEO).not.toBe('')
  })
})
