import { describe, expect, it } from 'vitest'

import { allFormatAbbrs, convertRows } from './convertRows'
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

describe('convertRows', () => {
  it('marks an ambiguous row assumed_order and honours the yx choice', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'yx',
      formats: ['DD']
    })

    expect(row.status).toBe('assumed_order')
    expect(row.interpretation).toBe('yx')
    expect(row.decimal?.lat).toBeCloseTo(29.9792, 4)
    expect(row.decimal?.lng).toBeCloseTo(31.1342, 4)
  })

  it('flips the reading for the xy choice', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'xy',
      formats: ['DD']
    })

    expect(row.interpretation).toBe('xy')
    expect(row.decimal?.lat).toBeCloseTo(31.1342, 4)
    expect(row.decimal?.lng).toBeCloseTo(29.9792, 4)
  })

  it('emits both readings in both mode, each marked ok', () => {
    const rows = convertRows(input(ambiguous), {
      order: 'both',
      formats: ['DD']
    })

    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.interpretation)).toEqual(['yx', 'xy'])
    expect(rows.every((row) => row.status === 'ok')).toBe(true)
  })

  it('emits a single n/a row for an unambiguous format even in both mode', () => {
    const rows = convertRows(input(unambiguous), {
      order: 'both',
      formats: ['DD']
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('ok')
    expect(rows[0].interpretation).toBe('n/a')
  })

  it('records a failed row without dropping it or its columns', () => {
    const rows = convertRows(input('not-a-coordinate'), {
      order: 'yx',
      formats: ['DD']
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('error')
    expect(rows[0].error).toBe('INVALID_FORMAT')
    expect(rows[0].original.name).toBe('row-0')
    expect(rows[0].formats).toEqual({})
    expect(rows[0].decimal).toBeUndefined()
  })

  it('returns only the requested formats', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'yx',
      formats: ['MGRS', 'DD']
    })

    expect(Object.keys(row.formats).sort()).toEqual(['DD', 'MGRS'])
  })

  it('exposes all 16 format abbreviations', () => {
    expect(allFormatAbbrs).toHaveLength(16)
    expect(allFormatAbbrs).toContain('DD')
    expect(allFormatAbbrs).toContain('JSON')
  })

  it('keeps one output row per input row when nothing is ambiguous', () => {
    const rows = convertRows(input(unambiguous, unambiguous), {
      order: 'yx',
      formats: ['DD']
    })

    expect(rows).toHaveLength(2)
  })
})
