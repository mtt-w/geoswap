// The three generated layers (scripts/generateCountryLayers.mjs), decoded
// for lookups. Points are (lat, lon); the data stores [lon, lat] pairs.

export interface RunGrid {
  cellDeg: number
  // Per row, south to north: the gaps between the columns where the row
  // flips in or out, starting out.
  rows: number[][]
}

export interface PolygonData {
  // Flat [lon, lat, lon, lat, …] rings; holes fall out by even-odd.
  rings: number[][]
}

// A grid answering "is this cell in?" in constant time per row search.
export function createRunGrid({ cellDeg, rows }: RunGrid) {
  const flips = rows.map((gaps) => {
    const columns = new Int32Array(gaps.length)
    let column = 0
    gaps.forEach((gap, i) => {
      column += gap
      columns[i] = column
    })
    return columns
  })
  const rowCount = flips.length
  const colCount = Math.round(360 / cellDeg)
  const clamp = (n: number, max: number) => Math.min(max - 1, Math.max(0, n))

  return {
    contains(lat: number, lon: number): boolean {
      const columns = flips[clamp(Math.floor((lat + 90) / cellDeg), rowCount)]
      const c = clamp(Math.floor((lon + 180) / cellDeg), colCount)
      // Flips at or before the column; odd means in.
      let lo = 0
      let hi = columns.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (columns[mid] <= c) lo = mid + 1
        else hi = mid
      }
      return lo % 2 === 1
    }
  }
}

const pointInRings = (rings: number[][], lat: number, lon: number) => {
  let inside = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i]
      const yi = ring[i + 1]
      const xj = ring[j]
      const yj = ring[j + 1]
      if (
        yi > lat !== yj > lat &&
        lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
      ) {
        inside = !inside
      }
    }
  }
  return inside
}

// Polygons searched in order, each behind its bounding box. The layers hold
// a few hundred polygons, so no spatial index is needed.
export function createPolygonLayer<T extends PolygonData>(polygons: T[]) {
  const boxes = polygons.map(({ rings }) => {
    let west = Infinity
    let south = Infinity
    let east = -Infinity
    let north = -Infinity
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i += 2) {
        west = Math.min(west, ring[i])
        east = Math.max(east, ring[i])
        south = Math.min(south, ring[i + 1])
        north = Math.max(north, ring[i + 1])
      }
    }
    return [west, south, east, north]
  })

  return {
    // The first polygon holding the point, or null.
    find(lat: number, lon: number): T | null {
      for (let i = 0; i < polygons.length; i++) {
        const [west, south, east, north] = boxes[i]
        if (lon < west || lon > east || lat < south || lat > north) continue
        if (pointInRings(polygons[i].rings, lat, lon)) return polygons[i]
      }
      return null
    }
  }
}
