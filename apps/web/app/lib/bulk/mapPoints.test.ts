import { describe, expect, it } from 'vitest'

import {
  bulkMapPoints,
  bulkPointBounds,
  type BulkPlotCandidate
} from './mapPoints'

const candidate = (
  rowIndex: number,
  position: BulkPlotCandidate['position'],
  overrides: Partial<BulkPlotCandidate> = {}
): BulkPlotCandidate => ({
  rowIndex,
  sourceIndex: rowIndex,
  interpretation: 'xy',
  position,
  latitude: position ? String(position[1]) : '',
  longitude: position ? String(position[0]) : '',
  ...overrides
})

describe('bulkMapPoints', () => {
  it('builds a clusterable point collection keyed by exported row', () => {
    const { points, unplottedCount } = bulkMapPoints([
      candidate(0, [31.13, 29.97], { interpretation: 'yx' }),
      candidate(1, [-74, 40.7], { sourceIndex: undefined })
    ])

    expect(unplottedCount).toBe(0)
    expect(points).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 0,
          geometry: { type: 'Point', coordinates: [31.13, 29.97] },
          properties: {
            rowIndex: 0,
            sourceIndex: 0,
            interpretation: 'yx',
            latitude: '29.97',
            longitude: '31.13'
          }
        },
        {
          type: 'Feature',
          id: 1,
          geometry: { type: 'Point', coordinates: [-74, 40.7] },
          // Unknown sources are omitted rather than stored as null.
          properties: {
            rowIndex: 1,
            interpretation: 'xy',
            latitude: '40.7',
            longitude: '-74'
          }
        }
      ]
    })
  })

  it('counts results that cannot be plotted', () => {
    const { points, unplottedCount } = bulkMapPoints([
      candidate(0, null),
      candidate(1, [Number.NaN, 1]),
      candidate(2, [181, 0]),
      candidate(3, [0, -91]),
      candidate(4, [180, -90])
    ])

    expect(unplottedCount).toBe(4)
    expect(points.features.map((point) => point.id)).toEqual([4])
  })
})

describe('bulkPointBounds', () => {
  it('returns null when nothing is plotted', () => {
    expect(bulkPointBounds(bulkMapPoints([]).points)).toBeNull()
  })

  it('spans every plotted point', () => {
    const { points } = bulkMapPoints([
      candidate(0, [31.13, 29.97]),
      candidate(1, [-74, 40.7]),
      candidate(2, [151.2, -33.87])
    ])

    expect(bulkPointBounds(points)).toEqual([
      [-74, -33.87],
      [151.2, 40.7]
    ])
  })

  it('collapses to a single point for one result', () => {
    const { points } = bulkMapPoints([candidate(0, [1, 2])])

    expect(bulkPointBounds(points)).toEqual([
      [1, 2],
      [1, 2]
    ])
  })
})
