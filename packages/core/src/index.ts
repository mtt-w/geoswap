export { formatNumberPrecision } from './formatNumber'
export {
  axisForOrder,
  buildConversionRows,
  coordinateFormatLabels,
  coordinateFormatOptions,
  parseWithFormatFallback
} from './display'
export { convertCoordinate, parseUniversal } from './parseUniversal'
export { detectFormat } from './parseUniversal/parsers/detectFormat'
export { basicPrecisionLevels, basicPrecisionPresets } from './precision'
export {
  crsDefinitions,
  crsShortName,
  findCrs,
  isInCrsBounds
} from './projections'
export type { CrsDefinition } from './projections'
export {
  advancedPrecisionOptions,
  createOutputFormatSettings,
  defaultCoordinatePreferences,
  defaultOutputFormats,
  effectiveLocationDetail,
  getEffectivePrecision,
  locationDetailLevels,
  normalizeCoordinatePreferences,
  outputFormatOptions,
  preferenceParseOptions
} from './preferences'
export type {
  AdvancedPrecisionSettings,
  CoordinatePreferences,
  CoordinatePreferencesInput,
  LocationDetailLevel,
  OutputFormatKey,
  OutputFormatSettings,
  PrecisionMode
} from './preferences'
export type { BasicPrecisionLevel, BasicPrecisionPreset } from './precision'
export type {
  BuildConversionRowsOptions,
  ConversionRow,
  ParseSubmittedResult,
  SubmittedFormatFallback
} from './display'
export type * from './parseUniversal/types'
