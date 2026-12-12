import {
  bulkOutputFormats,
  coordinateOutputOrders,
  formatToken,
  isOrderedPairFormat,
  type BulkOutputFormat,
  type CoordinateOutputOrder,
  type ErrorRowMode
} from '@/lib/bulk/constants'
import type { BulkOptions } from '@/lib/bulk/options'
import type { CsvCoordinateMapping, OrderMode } from '@/lib/bulk/types'
import type {
  AxisOrder,
  BasicPrecisionLevel,
  OutputFormatKey,
  OutputFormatSettings
} from '@geoswap/core'
import { outputFormatAbbrs } from '@geoswap/ui/converter'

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
  precision: BasicPrecisionLevel
}

const outputFormatKeyByAbbr = Object.fromEntries(
  Object.entries(outputFormatAbbrs).map(([key, abbr]) => [
    abbr,
    key as OutputFormatKey
  ])
) as Partial<Record<string, OutputFormatKey>>

export const allFormatSelections = (
  formatOptions: BulkFormatOption[]
): FormatSelections =>
  Object.fromEntries(
    formatOptions.map(({ value }) => [
      value,
      isOrderedPairFormat(value) ? [...coordinateOutputOrders] : null
    ])
  )

// The options the user's preferences start the form with.
export interface BulkFormDefaults {
  order?: AxisOrder
  outputFormats?: OutputFormatSettings
  padDecimals?: boolean
  precision?: BasicPrecisionLevel
}

export const formatSelectionsForPreferences = (
  formatOptions: BulkFormatOption[],
  outputFormats?: OutputFormatSettings
): FormatSelections => {
  if (!outputFormats) return allFormatSelections(formatOptions)

  return Object.fromEntries(
    formatOptions.flatMap(({ value }) => {
      const key = outputFormatKeyByAbbr[value]
      if (key && !outputFormats[key]) return []

      return [
        [value, isOrderedPairFormat(value) ? [...coordinateOutputOrders] : null]
      ]
    })
  )
}

export const syncBulkFormatSelections = (
  current: FormatSelections,
  formatOptions: BulkFormatOption[],
  nextFormats: OutputFormatSettings,
  prevFormats?: OutputFormatSettings
): FormatSelections => {
  let changed = false
  const next: FormatSelections = { ...current }

  for (const { value } of formatOptions) {
    const key = outputFormatKeyByAbbr[value]
    if (!key) continue

    const nextEnabled = nextFormats[key]
    if (prevFormats && prevFormats[key] === nextEnabled) continue

    if (nextEnabled) {
      if (next[value] === undefined) {
        next[value] = isOrderedPairFormat(value)
          ? [...coordinateOutputOrders]
          : null
        changed = true
      }
    } else if (value in next) {
      delete next[value]
      changed = true
    }
  }

  return changed ? next : current
}

export const defaultBulkFormValues = (
  formatOptions: BulkFormatOption[],
  defaults?: BulkFormDefaults
): BulkFormValues => ({
  altitudeColumn: '',
  coordinateColumn: '',
  csvMappingType: 'single',
  file: null,
  formatSelections: formatSelectionsForPreferences(
    formatOptions,
    defaults?.outputFormats
  ),
  latitudeColumn: '',
  longitudeColumn: '',
  order: defaults?.order ?? 'yx',
  outputs: ['csv'],
  padDecimals: defaults?.padDecimals ?? false,
  errorRows: 'all',
  precision: defaults?.precision ?? 'medium'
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
  errorRows: values.errorRows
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
