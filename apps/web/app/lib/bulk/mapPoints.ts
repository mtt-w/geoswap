import type { Feature, FeatureCollection, Point } from 'geojson'
import type { Interpretation } from 'geoswap/bulk'

/**
 * Properties of one plotted result. Kept flat and small so a MapLibre
 * clustered GeoJSON source can hold 20,000 of them.
 */
export interface BulkPointProperties {
  /** Zero-based exported row; locates the row in the Data tab. */
  rowIndex: number
  /** Zero-based source input record, when it can be determined. */
  sourceIndex?: number
  /** 'xy' = X,Y (blue), 'yx' = Y,X (lime), 'n/a' = no pair order. */
  interpretation: Interpretation
  /** The converted coordinate exactly as the CSV latitude column shows it. */
  latitude: string
  /** The converted coordinate exactly as the CSV longitude column shows it. */
  longitude: string
}

export type BulkPointFeature = Feature<Point, BulkPointProperties>
export type BulkPointCollection = FeatureCollection<Point, BulkPointProperties>

export interface BulkMapPoints {
  points: BulkPointCollection
  /** Exported results without a plottable coordinate (error rows). */
  unplottedCount: number
}

/** [[west, south], [east, north]], as MapLibre's fitBounds accepts. */
export type BulkPointBounds = [[number, number], [number, number]]

export interface BulkPlotCandidate {
  rowIndex: number
  sourceIndex?: number
  interpretation: Interpretation
  /** [lng, lat]; null when the exported row has no coordinate. */
  position: [number, number] | null
  latitude: string
  longitude: string
}

const isPlottable = (
  position: BulkPlotCandidate['position']
): position is [number, number] =>
  position !== null &&
  Number.isFinite(position[0]) &&
  Number.isFinite(position[1]) &&
  position[0] >= -180 &&
  position[0] <= 180 &&
  position[1] >= -90 &&
  position[1] <= 90

/**
 * Builds the point source for the Map tab. Feature ids are the exported row
 * index, so MapLibre feature-state and click handling map straight back to the
 * Data tab.
 */
export function bulkMapPoints(
  candidates: Iterable<BulkPlotCandidate>
): BulkMapPoints {
  const features: BulkPointFeature[] = []
  let unplottedCount = 0

  for (const candidate of candidates) {
    if (!isPlottable(candidate.position)) {
      unplottedCount++
      continue
    }

    features.push({
      type: 'Feature',
      id: candidate.rowIndex,
      geometry: { type: 'Point', coordinates: candidate.position },
      properties: {
        rowIndex: candidate.rowIndex,
        ...(candidate.sourceIndex === undefined
          ? {}
          : { sourceIndex: candidate.sourceIndex }),
        interpretation: candidate.interpretation,
        latitude: candidate.latitude,
        longitude: candidate.longitude
      }
    })
  }

  return {
    points: { type: 'FeatureCollection', features },
    unplottedCount
  }
}

/** Bounds for the initial fit, or null when nothing could be plotted. */
export function bulkPointBounds(
  points: BulkPointCollection
): BulkPointBounds | null {
  if (points.features.length === 0) return null

  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity

  for (const { geometry } of points.features) {
    const [lng, lat] = geometry.coordinates

    west = Math.min(west, lng)
    east = Math.max(east, lng)
    south = Math.min(south, lat)
    north = Math.max(north, lat)
  }

  return [
    [west, south],
    [east, north]
  ]
}

/** Wider than this and a fitted box would wrap around the globe. */
const globeSpanDegrees = 90

const radians = Math.PI / 180

/**
 * Whether points spread so wide that the map should show them as a globe
 * faced toward their spherical mean, rather than fit their box: a box's
 * middle can sit on the far side from every point.
 */
export const spansGlobe = ([[west, south], [east, north]]: BulkPointBounds) =>
  east - west > globeSpanDegrees || north - south > globeSpanDegrees

/**
 * The point on the globe facing the most of these [lng, lat] positions: the
 * direction of their mean unit vector. Null when they balance around the
 * globe and face no side.
 */
export function sphericalMean(
  positions: Array<[number, number]>
): [number, number] | null {
  let x = 0
  let y = 0
  let z = 0

  for (const [lng, lat] of positions) {
    const cosLat = Math.cos(lat * radians)

    x += cosLat * Math.cos(lng * radians)
    y += cosLat * Math.sin(lng * radians)
    z += Math.sin(lat * radians)
  }

  if (Math.hypot(x, y, z) < 1e-9) return null

  return [Math.atan2(y, x) / radians, Math.atan2(z, Math.hypot(x, y)) / radians]
}

/**
 * Where the map first looks. Points within a region fit their bounds; points
 * spread around the world face the globe toward their spherical mean.
 */
export function bulkPointView(
  points: BulkPointCollection
): { bounds: BulkPointBounds } | { center: [number, number] } | null {
  const bounds = bulkPointBounds(points)

  if (!bounds) return null
  if (!spansGlobe(bounds)) return { bounds }

  const [[west, south], [east, north]] = bounds

  return {
    center: sphericalMean(
      points.features.map(
        ({ geometry }) => geometry.coordinates as [number, number]
      )
    ) ?? [(west + east) / 2, (south + north) / 2]
  }
}

// MapLibre's world is 512px wide at zoom 0, doubling with each zoom level.
const worldSize = 512

const mercatorX = (lng: number) => (lng + 180) / 360
const mercatorY = (lat: number) =>
  (180 - Math.log(Math.tan(Math.PI / 4 + (lat * radians) / 2)) / radians) / 360

/**
 * The centre and zoom that fit [lng, lat] positions within a width × height
 * of screen, in Mercator. Independent of the current view, unlike MapLibre's
 * globe cameraForBounds, which drifts when the positions are far from where
 * the map is looking. Infinite zoom for a single spot: clamp it.
 */
export function mercatorFit(
  positions: Array<[number, number]>,
  { height, width }: { height: number; width: number }
): { center: [number, number]; zoom: number } {
  const xs = positions.map(([lng]) => mercatorX(lng))
  const ys = positions.map(([, lat]) => mercatorY(lat))
  const [west, east] = [Math.min(...xs), Math.max(...xs)]
  const [north, south] = [Math.min(...ys), Math.max(...ys)]
  const x = (west + east) / 2
  const y = (north + south) / 2

  return {
    center: [
      x * 360 - 180,
      Math.atan(Math.exp((180 - y * 360) * radians)) / radians / 0.5 - 90
    ],
    zoom: Math.log2(
      Math.min(
        width / ((east - west) * worldSize),
        height / ((south - north) * worldSize)
      )
    )
  }
}
