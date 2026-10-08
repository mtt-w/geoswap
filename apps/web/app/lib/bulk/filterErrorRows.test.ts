import { describe, expect, it } from 'vitest'

import { convertRows } from './convertRows'
import { filterErrorRows } from './filterErrorRows'
import type { OutputRow } from './types'

describe('filterErrorRows', () => {
  const rows = convertRows(
    {
      headers: ['coordinate'],
      rows: ['POINT(31.1342 29.9792)', '200 100', 'not-a-coordinate'].map(
        (coordinate) => ({ original: { coordinate }, coordinate })
      )
    },
    {
      order: 'both',
      formats: ['DD_YX'],
      precision: 'medium',
      padDecimals: false
    }
  )

  it('keeps all attempts in all mode', () => {
    expect(filterErrorRows(rows, 'all')).toHaveLength(6)
  })

  it('omits alternate failures but retains all attempts for failed inputs', () => {
    const filtered = filterErrorRows(rows, 'failed-inputs')

    expect(filtered).toHaveLength(5)
    expect(filtered.filter((row) => row.status === 'ok')).toHaveLength(1)
    expect(filtered.filter((row) => row.status === 'error')).toHaveLength(4)
    expect(filtered[0].original.coordinate).toBe('POINT(31.1342 29.9792)')
    expect(filtered[0].status).toBe('ok')
  })

  it('omits every failure in none mode', () => {
    expect(filterErrorRows(rows, 'none').map((row) => row.status)).toEqual([
      'ok'
    ])
    expect(
      filterErrorRows(
        rows.filter((row) => row.status === 'error'),
        'none'
      )
    ).toEqual([])
  })

  it('does not group distinct inputs by their column values', () => {
    const success: OutputRow = {
      original: { coordinate: 'same columns' },
      interpretation: 'yx',
      status: 'ok',
      error: '',
      formats: {},
      decimal: { lat: 29, lng: 31 }
    }
    const failure: OutputRow = {
      original: { coordinate: 'same columns' },
      interpretation: 'yx',
      status: 'error',
      error: 'Failed input',
      formats: {}
    }

    expect(filterErrorRows([success, failure], 'failed-inputs')).toEqual([
      success,
      failure
    ])
  })
})
