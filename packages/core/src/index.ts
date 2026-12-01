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
export type { BasicPrecisionLevel, BasicPrecisionPreset } from './precision'
export type {
  BuildConversionRowsOptions,
  ConversionRow,
  ParseSubmittedResult,
  SubmittedFormatFallback
} from './display'
export type * from './parseUniversal/types'
