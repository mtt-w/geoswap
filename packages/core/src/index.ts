export { formatNumberPrecision } from './formatNumber'
export {
  axisForOrder,
  buildConversionRows,
  coordinateFormatLabels,
  coordinateFormatOptions,
  parseWithFormatFallback
} from './display'
export {
  convertCoordinate,
  parseUniversal,
  UTM_UNSUPPORTED_VALUE
} from './parseUniversal'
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
  getEffectivePrecision,
  normalizeCoordinatePreferences,
  outputFormatOptions,
  preferenceParseOptions
} from './preferences'
export type {
  AdvancedPrecisionSettings,
  CoordinatePreferences,
  CoordinatePreferencesInput,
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
