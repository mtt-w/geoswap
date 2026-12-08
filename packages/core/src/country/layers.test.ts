import { describe, expect, it } from 'vitest'

import { createPolygonLayer, createRunGrid } from './layers'

describe('createRunGrid', () => {
  // 90 degree cells: 2 rows of 4. The south row is in from column 1 to 2,
  // the north row only in column 3.
  const grid = createRunGrid({ cellDeg: 90, rows: [[1, 2], [3]] })

  it.each([
    [-45, -135, false],
    [-45, -45, true],
    [-45, 45, true],
    [-45, 135, false],
    [45, 45, false],
    [45, 135, true]
  ])('answers %s, %s as %s', (lat, lon, inside) => {
    expect(grid.contains(lat, lon)).toBe(inside)
  })

  it('keeps the poles and the antimeridian on the grid', () => {
    expect(grid.contains(-90, -45)).toBe(true)
    expect(grid.contains(90, 135)).toBe(true)
    expect(grid.contains(45, 180)).toBe(true)
    expect(grid.contains(-45, -180)).toBe(false)
  })

  it('treats a row with no runs as out', () => {
    expect(createRunGrid({ cellDeg: 90, rows: [[], []] }).contains(0, 0)).toBe(
      false
    )
  })
})

describe('createPolygonLayer', () => {
  // A 10 degree square with a 2 degree hole in the middle.
  const square = {
    name: 'square',
    rings: [
      [0, 0, 10, 0, 10, 10, 0, 10, 0, 0],
      [4, 4, 6, 4, 6, 6, 4, 6, 4, 4]
    ]
  }
  const layer = createPolygonLayer([square])

  it('finds a point inside', () => {
    expect(layer.find(2, 2)).toBe(square)
  })

  it('leaves a point in the hole out', () => {
    expect(layer.find(5, 5)).toBeNull()
  })

  it('leaves a point outside the box out', () => {
    expect(layer.find(20, 20)).toBeNull()
  })

  it('returns the first polygon that holds the point', () => {
    const inner = { name: 'inner', rings: [[1, 1, 3, 1, 3, 3, 1, 3, 1, 1]] }
    expect(createPolygonLayer([inner, square]).find(2, 2)).toBe(inner)
  })
})
