import {
  bulkOutputFormats,
  coordinateOutputOrders,
  formatToken,
  isOrderedPairFormat,
  type BulkOutputFormat,
  type CoordinateOutputOrder,
  type ErrorRowMode,
  type FormatErrorMode
} from '@/lib/bulk/constants'
import type { BulkOptions } from '@/lib/bulk/options'
import type { CsvCoordinateMapping, OrderMode } from '@/lib/bulk/types'
import type { BasicPrecisionLevel } from '@geoswap/core'

import { bulkInputFileType, type BulkInputFileType } from './bulkFile'

export interface BulkFormatOption {
  label: string
  value: string
}

export type FormatSelections = Record<
  string,
  CoordinateOutputOrder[] | null | undefined
>

export interface BulkFormValues {
  altitudeColumn: string
  coordinateColumn: string
  csvMappingType: CsvCoordinateMapping['type']
  file: File | null
  formatSelections: FormatSelections
  latitudeColumn: string
  longitudeColumn: string
  order: OrderMode
  outputs: BulkOutputFormat[]
  padDecimals: boolean
  errorRows: ErrorRowMode
  formatErrors: FormatErrorMode
  precision: BasicPrecisionLevel
}

export const allFormatSelections = (
  formatOptions: BulkFormatOption[]
): FormatSelections =>
  Object.fromEntries(
    formatOptions.map(({ value }) => [
      value,
      isOrderedPairFormat(value) ? [...coordinateOutputOrders] : null
    ])
  )

// The options a signed-in user's preferences start the form with.
export type BulkFormDefaults = Pick<BulkFormValues, 'padDecimals' | 'precision'>

export const defaultBulkFormValues = (
  formatOptions: BulkFormatOption[],
  defaults?: BulkFormDefaults
): BulkFormValues => ({
  altitudeColumn: '',
  coordinateColumn: '',
  csvMappingType: 'single',
  file: null,
  formatSelections: allFormatSelections(formatOptions),
  latitudeColumn: '',
  longitudeColumn: '',
  order: 'yx',
  outputs: ['csv'],
  padDecimals: false,
  errorRows: 'all',
  formatErrors: 'reason',
  precision: 'medium',
  ...defaults
})

export const selectedBulkFormats = (
  formatOptions: BulkFormatOption[],
  selections: FormatSelections
): string[] =>
  formatOptions.flatMap(({ value }) => {
    const selection = selections[value]

    if (selection === undefined) return []

    return Array.isArray(selection)
      ? selection.map((outputOrder) => formatToken(value, outputOrder))
      : [value]
  })

/**
 * The options object sent to /api/convert/bulk. The live preview, the
 * request, and the conversion fingerprint all use this one value.
 */
export const bulkRequestOptions = (
  values: BulkFormValues,
  fileType: BulkInputFileType,
  formatOptions: BulkFormatOption[]
): BulkOptions => ({
  fileType,
  csvMapping:
    fileType === 'csv'
      ? values.csvMappingType === 'single'
        ? { type: 'single', coordinateColumn: values.coordinateColumn }
        : {
            type: 'separate',
            latitudeColumn: values.latitudeColumn,
            longitudeColumn: values.longitudeColumn,
            ...(values.altitudeColumn
              ? { altitudeColumn: values.altitudeColumn }
              : {})
          }
      : undefined,
  order: values.order,
  formats: selectedBulkFormats(formatOptions, values.formatSelections),
  precision: values.precision,
  padDecimals: values.padDecimals,
  errorRows: values.errorRows,
  formatErrors: values.formatErrors
})

export const separateColumnsAreDistinct = ({
  altitudeColumn,
  latitudeColumn,
  longitudeColumn
}: Pick<
  BulkFormValues,
  'altitudeColumn' | 'latitudeColumn' | 'longitudeColumn'
>): boolean => {
  const columns = [
    latitudeColumn,
    longitudeColumn,
    ...(altitudeColumn ? [altitudeColumn] : [])
  ]

  return new Set(columns).size === columns.length
}

export const validateBulkForm = (
  values: BulkFormValues
): string | undefined => {
  if (!values.file || !bulkInputFileType(values.file.name)) {
    return 'Choose a CSV, TXT, or GeoJSON file.'
  }

  if (bulkInputFileType(values.file.name) === 'csv') {
    if (values.csvMappingType === 'single' && !values.coordinateColumn) {
      return 'Choose the coordinate column.'
    }

    if (
      values.csvMappingType === 'separate' &&
      (!values.latitudeColumn ||
        !values.longitudeColumn ||
        !separateColumnsAreDistinct(values))
    ) {
      return 'Choose distinct latitude and longitude columns.'
    }
  }

  const hasFormat = Object.values(values.formatSelections).some(
    (selection) =>
      selection === null || (Array.isArray(selection) && selection.length > 0)
  )

  if (!hasFormat) {
    return 'Choose at least one output format.'
  }

  if (!values.outputs.some((output) => bulkOutputFormats.includes(output))) {
    return 'Choose at least one download type.'
  }

  return undefined
}
