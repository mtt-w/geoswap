import { describe, expect, it } from 'vitest'

import {
  bulkMapPoints,
  bulkPointBounds,
  bulkPointView,
  mercatorFit,
  sphericalMean,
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

describe('bulkPointView', () => {
  it('fits regional points to their bounds', () => {
    const { points } = bulkMapPoints([
      candidate(0, [-80, 40.4]),
      candidate(1, [-74.6, 40.4])
    ])

    expect(bulkPointView(points)).toEqual({
      bounds: [
        [-80, 40.4],
        [-74.6, 40.4]
      ]
    })
  })

  it('faces the globe toward most points when they span the world', () => {
    // Five records in Pennsylvania and one in the Arctic far to the east: the
    // box middle (20°E) faces away from Pennsylvania entirely.
    const { points } = bulkMapPoints([
      ...[0, 1, 2, 3, 4].map((index) => candidate(index, [-80, 40.4])),
      candidate(5, [120, 85])
    ])
    const view = bulkPointView(points)

    expect(view).toHaveProperty('center')
    const [lng, lat] = (view as { center: [number, number] }).center
    expect(lng).toBeLessThan(-60)
    expect(lat).toBeGreaterThan(40)
  })

  it('returns null when nothing is plotted', () => {
    expect(bulkPointView(bulkMapPoints([]).points)).toBeNull()
  })
})

describe('sphericalMean', () => {
  it('faces both readings of a far-flung pair, each short of the horizon', () => {
    // Pittsburgh, and its swapped reading in Antarctica.
    const pair: Array<[number, number]> = [
      [-79.982, 40.446],
      [40.446, -79.982]
    ]
    const center = sphericalMean(pair)
    const toRadians = Math.PI / 180
    const angle = (
      [lngA, latA]: [number, number],
      [lngB, latB]: [number, number]
    ) =>
      Math.acos(
        Math.sin(latA * toRadians) * Math.sin(latB * toRadians) +
          Math.cos(latA * toRadians) *
            Math.cos(latB * toRadians) *
            Math.cos((lngA - lngB) * toRadians)
      ) / toRadians

    expect(center).not.toBeNull()
    for (const position of pair) {
      expect(angle(center as [number, number], position)).toBeLessThan(80)
    }
  })

  it('faces no side for points balanced around the globe', () => {
    expect(
      sphericalMean([
        [0, 0],
        [180, 0]
      ])
    ).toBeNull()
  })
})

describe('mercatorFit', () => {
  it('centres between two points and zooms until they fill the space', () => {
    // Alexandria and Giza: a pair 1.15° apart in each axis.
    const { center, zoom } = mercatorFit(
      [
        [29.9792, 31.1342],
        [31.1342, 29.9792]
      ],
      { width: 400, height: 400 }
    )

    expect(center[0]).toBeCloseTo(30.5567, 3)
    expect(center[1]).toBeCloseTo(30.5585, 1)
    // 1.155° is 1.155 / 360 of a 512 × 2^zoom px world. Mercator stretches
    // the north–south span by 1 / cos(30.56°), so latitude limits the zoom:
    // 400px tall needs about 7.7.
    const span = ((1.155 / 360) * 512) / Math.cos((30.56 * Math.PI) / 180)

    expect(zoom).toBeCloseTo(Math.log2(400 / span), 1)
  })

  it('zooms without limit on a single spot, for the caller to clamp', () => {
    expect(
      mercatorFit(
        [
          [45, 45],
          [45, 45]
        ],
        { width: 400, height: 400 }
      ).zoom
    ).toBe(Infinity)
  })
})
