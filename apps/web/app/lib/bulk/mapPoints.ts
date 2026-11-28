import type { Feature, FeatureCollection, Point } from 'geojson'

import type { Interpretation } from './types'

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
