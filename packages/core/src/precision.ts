import type { PrecisionOptions } from './parseUniversal/types'

export const basicPrecisionLevels = ['low', 'medium', 'high'] as const

export type BasicPrecisionLevel = (typeof basicPrecisionLevels)[number]

export type BasicPrecisionPreset = Required<
  Pick<
    PrecisionOptions,
    | 'decimal'
    | 'dms'
    | 'ddm'
    | 'utm'
    | 'mgrs'
    | 'maidenhead'
    | 'geohash'
    | 'plusCode'
    | 'ecef'
  >
> & {
  // Decimals for projected systems' easting and northing (Pro). Display
  // only: the parser never sees it.
  projected: number
}

export const basicPrecisionPresets = {
  low: {
    decimal: 3,
    dms: 0,
    ddm: 1,
    utm: 0,
    mgrs: 6,
    maidenhead: 8,
    geohash: 7,
    plusCode: 8,
    ecef: 0,
    projected: 0
  },
  medium: {
    decimal: 5,
    dms: 1,
    ddm: 3,
    utm: 0,
    mgrs: 10,
    maidenhead: 12,
    geohash: 10,
    plusCode: 12,
    ecef: 0,
    projected: 0
  },
  high: {
    decimal: 7,
    dms: 3,
    ddm: 5,
    utm: 2,
    mgrs: 10,
    maidenhead: 14,
    geohash: 12,
    plusCode: 15,
    ecef: 2,
    projected: 2
  }
} as const satisfies Record<BasicPrecisionLevel, BasicPrecisionPreset>
