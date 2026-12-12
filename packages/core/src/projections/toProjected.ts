import proj4 from 'proj4'

import { formatNumberPrecision } from '../formatNumber'
import { isInCrsBounds } from './definitions'
import type { CrsDefinition } from './types'

export type ProjectedCoordinate =
  | {
      status: 'projected'
      x: number
      y: number
      // Easting, northing at the requested precision.
      value: string
    }
  // The point is outside the system's area of use, where its numbers would
  // be meaningless.
  | { status: 'outside' }

export interface ProjectionOptions {
  // Decimal places for the easting and northing.
  precision?: number
  padDecimals?: boolean
}

const converters = new Map<number, proj4.Converter>()

const converterFor = ({ code, proj4: definition }: CrsDefinition) => {
  let converter = converters.get(code)
  if (!converter) {
    converter = proj4('WGS84', definition)
    converters.set(code, converter)
  }

  return converter
}

// A WGS 84 point in a projected system, as easting and northing in the
// system's units.
export function toProjected(
  lat: number,
  lng: number,
  definition: CrsDefinition,
  options: ProjectionOptions = {}
): ProjectedCoordinate {
  if (!isInCrsBounds(definition, lat, lng)) return { status: 'outside' }

  const [x, y] = converterFor(definition).forward([lng, lat])
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { status: 'outside' }

  const precision = options.precision ?? 2
  const format = (value: number) =>
    formatNumberPrecision(value, precision, options.padDecimals === true)

  return { status: 'projected', x, y, value: `${format(x)}, ${format(y)}` }
}
