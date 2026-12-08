import type { AxisOrder, PrecisionOptions } from './parseUniversal/types'
import {
  basicPrecisionPresets,
  type BasicPrecisionLevel,
  type BasicPrecisionPreset
} from './precision'
import { findCrs } from './projections'

// How a person likes coordinates shown: the settings the extension stores in
// browser storage and the web app stores on the account. Both read stored
// values through normalizeCoordinatePreferences(), so older or partial
// values stay compatible.

export const outputFormatOptions = [
  { key: 'decimalDegrees', label: 'Decimal Degrees' },
  { key: 'ddm', label: 'DDM' },
  { key: 'packedDdm', label: 'Packed DDM' },
  { key: 'dms', label: 'DMS' },
  { key: 'packedDms', label: 'Packed DMS' },
  { key: 'utm', label: 'UTM' },
  { key: 'mgrs', label: 'MGRS' },
  { key: 'usng', label: 'USNG' },
  { key: 'maidenhead', label: 'Maidenhead' },
  { key: 'geohash', label: 'Geohash' },
  { key: 'plusCode', label: 'Plus Code' },
  { key: 'gars', label: 'GARS' },
  { key: 'georef', label: 'GEOREF' },
  { key: 'ecef', label: 'ECEF' },
  { key: 'geojson', label: 'GeoJSON' },
  { key: 'wkt', label: 'WKT' }
] as const

export type OutputFormatKey = (typeof outputFormatOptions)[number]['key']
export type OutputFormatSettings = Record<OutputFormatKey, boolean>
export type PrecisionMode = 'basic' | 'advanced'
export type AdvancedPrecisionSettings = BasicPrecisionPreset

// How much a reading's location says. Low is the country, sea or ocean,
// for everyone. Medium is the place (district, city), on Pro. High is the
// street address, coming in a tier above Pro.
export const locationDetailLevels = ['low', 'medium', 'high'] as const
export type LocationDetailLevel = (typeof locationDetailLevels)[number]

export interface CoordinatePreferences {
  coordinateOrder: AxisOrder
  outputFormats: OutputFormatSettings
  precisionMode: PrecisionMode
  basicPrecision: BasicPrecisionLevel
  advancedPrecision: AdvancedPrecisionSettings
  padDecimals: boolean
  preserveAltitude: boolean
  // EPSG codes of the projected systems shown with each reading (Pro), in
  // the order they were added.
  projections: number[]
  locationDetail: LocationDetailLevel
}

export type CoordinatePreferencesInput = Partial<
  Omit<CoordinatePreferences, 'advancedPrecision' | 'outputFormats'>
> & {
  // The extension's original single precision setting, before per-format
  // precision existed.
  decimalPrecision?: number
  advancedPrecision?: Partial<AdvancedPrecisionSettings>
  outputFormats?: Partial<OutputFormatSettings>
}

const outputFormatKeys = outputFormatOptions.map(({ key }) => key)

export const createOutputFormatSettings = (
  enabled: boolean
): OutputFormatSettings =>
  outputFormatKeys.reduce(
    (formats, key) => ({ ...formats, [key]: enabled }),
    {} as OutputFormatSettings
  )

export const defaultOutputFormats = createOutputFormatSettings(true)

export const defaultCoordinatePreferences: CoordinatePreferences = {
  coordinateOrder: 'yx',
  outputFormats: defaultOutputFormats,
  precisionMode: 'basic',
  basicPrecision: 'medium',
  advancedPrecision: basicPrecisionPresets.medium,
  padDecimals: false,
  preserveAltitude: true,
  projections: [],
  locationDetail: 'medium'
}

export const advancedPrecisionOptions = [
  {
    key: 'decimal',
    label: 'Decimal Degrees (DD)',
    valueLabel: 'Decimal places',
    min: 0,
    max: 15,
    step: 1
  },
  {
    key: 'dms',
    label: 'DMS',
    valueLabel: 'Seconds decimal places',
    min: 0,
    max: 6,
    step: 1
  },
  {
    key: 'ddm',
    label: 'DDM',
    valueLabel: 'Minutes decimal places',
    min: 0,
    max: 8,
    step: 1
  },
  {
    key: 'utm',
    label: 'UTM',
    valueLabel: 'Easting/Northing decimals',
    min: 0,
    max: 3,
    step: 1
  },
  {
    key: 'mgrs',
    label: 'MGRS',
    valueLabel: 'Grid precision digits',
    min: 2,
    max: 10,
    step: 2
  },
  {
    key: 'geohash',
    label: 'Geohash',
    valueLabel: 'Character length',
    min: 1,
    max: 15,
    step: 1
  },
  {
    key: 'plusCode',
    label: 'Plus Code',
    valueLabel: 'Code length',
    min: 2,
    max: 15,
    step: 1
  },
  {
    key: 'maidenhead',
    label: 'Maidenhead',
    valueLabel: 'Character length',
    min: 4,
    max: 14,
    step: 2
  },
  {
    key: 'ecef',
    label: 'ECEF',
    valueLabel: 'Decimal places for X/Y/Z',
    min: 0,
    max: 3,
    step: 1
  },
  {
    key: 'projected',
    label: 'Projections',
    valueLabel: 'Easting/Northing decimals',
    min: 0,
    max: 3,
    step: 1
  }
] as const satisfies ReadonlyArray<{
  key: keyof AdvancedPrecisionSettings
  label: string
  valueLabel: string
  min: number
  max: number
  step: number
}>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const clampNumber = (
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  step: number
): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  const rounded = Math.round(value / step) * step

  return Math.min(max, Math.max(min, rounded))
}

const normalizeAdvancedPrecision = (
  preferences?: CoordinatePreferencesInput | null
): AdvancedPrecisionSettings => {
  const stored = isRecord(preferences?.advancedPrecision)
    ? preferences.advancedPrecision
    : undefined

  return advancedPrecisionOptions.reduce((precision, option) => {
    const storedValue =
      option.key === 'decimal'
        ? (stored?.decimal ?? preferences?.decimalPrecision)
        : stored?.[option.key]

    const normalizedValue = clampNumber(
      storedValue,
      defaultCoordinatePreferences.advancedPrecision[option.key],
      option.min,
      option.max,
      option.step
    )

    return {
      ...precision,
      [option.key]:
        option.key === 'plusCode' &&
        normalizedValue < 10 &&
        normalizedValue % 2 === 1
          ? normalizedValue === 9
            ? 10
            : normalizedValue + 1
          : normalizedValue
    }
  }, {} as AdvancedPrecisionSettings)
}

const normalizeBasicPrecision = (value: unknown): BasicPrecisionLevel => {
  if (value === 'low') return 'low'
  if (value === 'high') return 'high'

  return defaultCoordinatePreferences.basicPrecision
}

const booleanOr = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback

// Known systems only, each once, in the order they were added.
const normalizeProjections = (value: unknown): number[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (code): code is number =>
              typeof code === 'number' && findCrs(code) !== undefined
          )
        )
      ]
    : []

// High isn't built yet, so it reads as Medium until it is.
const normalizeLocationDetail = (value: unknown): LocationDetailLevel =>
  value === 'low' ? 'low' : defaultCoordinatePreferences.locationDetail

// Accepts anything, so it can read untrusted stored or submitted values.
export const normalizeCoordinatePreferences = (
  preferences?: CoordinatePreferencesInput | null
): CoordinatePreferences => {
  const input = isRecord(preferences) ? preferences : undefined
  const storedFormats = isRecord(input?.outputFormats)
    ? input.outputFormats
    : undefined
  const outputFormats = outputFormatKeys.reduce(
    (formats, key) => ({
      ...formats,
      [key]: booleanOr(storedFormats?.[key], defaultOutputFormats[key])
    }),
    {} as OutputFormatSettings
  )

  return {
    coordinateOrder:
      input?.coordinateOrder === 'xy'
        ? 'xy'
        : defaultCoordinatePreferences.coordinateOrder,
    outputFormats,
    precisionMode:
      input?.precisionMode === 'advanced'
        ? 'advanced'
        : defaultCoordinatePreferences.precisionMode,
    basicPrecision: normalizeBasicPrecision(input?.basicPrecision),
    advancedPrecision: normalizeAdvancedPrecision(input),
    padDecimals: booleanOr(
      input?.padDecimals,
      defaultCoordinatePreferences.padDecimals
    ),
    preserveAltitude: booleanOr(
      input?.preserveAltitude,
      defaultCoordinatePreferences.preserveAltitude
    ),
    projections: normalizeProjections(input?.projections),
    locationDetail: normalizeLocationDetail(input?.locationDetail)
  }
}

// The level a reading's location is looked up at: the lower of the setting
// and what the account allows. Everyone gets Low; Pro gets Medium. A free
// account keeps its setting, so upgrading needs no settings change.
export const effectiveLocationDetail = (
  setting: LocationDetailLevel,
  { pro }: { pro: boolean }
): LocationDetailLevel => (pro && setting !== 'low' ? 'medium' : 'low')

export const getEffectivePrecision = (
  preferences: Pick<
    CoordinatePreferences,
    'precisionMode' | 'basicPrecision' | 'advancedPrecision'
  >
): AdvancedPrecisionSettings =>
  preferences.precisionMode === 'basic'
    ? basicPrecisionPresets[preferences.basicPrecision]
    : preferences.advancedPrecision

// The parser options that apply the preferences at submit time. Projected
// precision is display only, so it stays out.
export const preferenceParseOptions = (
  preferences: CoordinatePreferences
): PrecisionOptions => {
  const { projected: _projected, ...precision } =
    getEffectivePrecision(preferences)

  return {
    ...precision,
    padDecimals: preferences.padDecimals,
    preserveAltitude: preferences.preserveAltitude
  }
}
