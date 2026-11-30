import { basicPrecisionLevels, type BasicPrecisionLevel } from '@geoswap/core'

import {
  decodeFormatToken,
  errorRowModes,
  formatErrorModes,
  isOrderedPairFormat,
  type ErrorRowMode,
  type FormatErrorMode
} from './constants'
import { allFormatAbbrs } from './convertRows'
import { BulkError, type CsvCoordinateMapping, type OrderMode } from './types'

export interface BulkOptions {
  fileType: 'csv' | 'geojson' | 'txt'
  csvMapping?: CsvCoordinateMapping
  order: OrderMode
  formats: string[]
  precision: BasicPrecisionLevel
  padDecimals: boolean
  errorRows: ErrorRowMode
  formatErrors: FormatErrorMode
}

const fileTypes = new Set<BulkOptions['fileType']>(['csv', 'geojson', 'txt'])
const orderModes = new Set<OrderMode>(['yx', 'xy', 'both'])
const precisionLevels = new Set<BasicPrecisionLevel>(basicPrecisionLevels)
const supportedFormats = new Set(allFormatAbbrs)
const invalidOptions = (message: string) =>
  new BulkError('invalid_request', message, 422)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFileType = (value: unknown): value is BulkOptions['fileType'] =>
  typeof value === 'string' && fileTypes.has(value as BulkOptions['fileType'])

const isOrderMode = (value: unknown): value is OrderMode =>
  typeof value === 'string' && orderModes.has(value as OrderMode)

const isPrecisionLevel = (value: unknown): value is BasicPrecisionLevel =>
  typeof value === 'string' && precisionLevels.has(value as BasicPrecisionLevel)

const trimmedString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined

const parseFormats = (value: unknown): string[] => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((format) => typeof format !== 'string') ||
    new Set(value).size !== value.length
  ) {
    throw invalidOptions(
      'Choose one or more unique, supported conversion formats.'
    )
  }

  for (const token of value) {
    const { format, outputOrder } = decodeFormatToken(token)

    if (!supportedFormats.has(format)) {
      throw invalidOptions(`Choose a supported conversion format: ${token}.`)
    }

    if (isOrderedPairFormat(format) && !outputOrder) {
      throw invalidOptions(
        `Choose ${format}_YX, ${format}_XY, or both output formats.`
      )
    }
  }

  return value as string[]
}

const parseCsvMapping = (value: unknown): CsvCoordinateMapping => {
  if (!isRecord(value)) {
    throw invalidOptions('Choose how the CSV stores its coordinates.')
  }

  if (value.type === 'single') {
    const coordinateColumn = trimmedString(value.coordinateColumn)

    if (!coordinateColumn) {
      throw invalidOptions('Choose the CSV column that contains coordinates.')
    }

    return { type: 'single', coordinateColumn }
  }

  if (value.type === 'separate') {
    const latitudeColumn = trimmedString(value.latitudeColumn)
    const longitudeColumn = trimmedString(value.longitudeColumn)
    const altitudeColumn = trimmedString(value.altitudeColumn)

    if (!latitudeColumn || !longitudeColumn) {
      throw invalidOptions('Choose both latitude and longitude columns.')
    }

    const selected = [
      latitudeColumn,
      longitudeColumn,
      ...(altitudeColumn ? [altitudeColumn] : [])
    ]

    if (new Set(selected).size !== selected.length) {
      throw invalidOptions(
        'Latitude, longitude, and altitude must use different columns.'
      )
    }

    return {
      type: 'separate',
      latitudeColumn,
      longitudeColumn,
      ...(altitudeColumn ? { altitudeColumn } : {})
    }
  }

  throw invalidOptions('Choose a supported CSV coordinate mapping.')
}

export function parseBulkOptions(rawOptions: string): BulkOptions {
  let value: unknown

  try {
    value = JSON.parse(rawOptions)
  } catch {
    throw invalidOptions('The conversion options are not valid JSON.')
  }

  return validateBulkOptions(value)
}

/**
 * Validates options that are already a value. The client preview runs the
 * same validation the route applies to the options it will submit.
 */
export function validateBulkOptions(value: unknown): BulkOptions {
  if (!isRecord(value)) {
    throw invalidOptions('Expected conversion options to be an object.')
  }

  const {
    fileType,
    csvMapping,
    order,
    formats,
    precision,
    padDecimals,
    errorRows = 'all',
    formatErrors = 'reason'
  } = value

  if (!isFileType(fileType)) {
    throw invalidOptions('Choose CSV, TXT, or GeoJSON as the input file type.')
  }

  if (!isOrderMode(order)) {
    throw invalidOptions('Choose Y,X, X,Y, or Both as the coordinate order.')
  }

  if (!isPrecisionLevel(precision)) {
    throw invalidOptions('Choose low, medium, or high output precision.')
  }

  if (typeof padDecimals !== 'boolean') {
    throw invalidOptions('Choose whether decimal values should be padded.')
  }

  if (
    typeof errorRows !== 'string' ||
    !errorRowModes.includes(errorRows as ErrorRowMode)
  ) {
    throw invalidOptions('Choose all, failed-inputs, or none for error rows.')
  }

  if (
    typeof formatErrors !== 'string' ||
    !formatErrorModes.includes(formatErrors as FormatErrorMode)
  ) {
    throw invalidOptions('Choose reason or blank for format errors.')
  }

  return {
    fileType,
    csvMapping: fileType === 'csv' ? parseCsvMapping(csvMapping) : undefined,
    order,
    formats: parseFormats(formats),
    precision,
    padDecimals,
    errorRows: errorRows as ErrorRowMode,
    formatErrors: formatErrors as FormatErrorMode
  }
}
