import {
  axisForOrder,
  buildConversionRows,
  coordinateFormatLabels,
  detectFormat,
  formatNumberPrecision,
  parseWithFormatFallback,
  type AxisOrder,
  type ConversionOutput,
  type ConversionRow,
  type CoordinateFormat,
  type ParseSubmittedResult,
  type PrecisionOptions
} from 'geoswap'
import type { LngLat } from 'maplibre-gl'

import {
  getEffectivePrecision,
  type CoordinatePreferences,
  type OutputFormatKey,
  type OutputFormatSettings
} from '../preferences'
import {
  buildConverterResultRows,
  defaultRowDisplay,
  type ConverterResultRow,
  type ConverterRowDisplay
} from './conversionRows'
import { alexandria, demoPresets, giza } from './samples'

export interface HeroReading {
  letter: 'A' | 'B'
  color: 'blue' | 'lime'
  order: 'Lat, Lng' | 'Lng, Lat'
  utmConvention?: 'Hemisphere S' | 'Band S (north)'
  lat: number
  lng: number
  // Display coordinate in the reading's own order, so it matches the input.
  coordinate: string
  place: string
  // A hand-written demo name, which a location lookup does not replace.
  named: boolean
  output: ConversionOutput
}

export { demoPresets as heroSamples }

export const defaultHeroSample =
  demoPresets.find((sample) => sample.ambiguous) ?? demoPresets[0]

// The format select follows the input while typing, as in the signed-in
// converter. Display only: it never parses.
export const formatHintFor = (input: string): CoordinateFormat => {
  if (!input.trim()) return 'Unknown'
  const format = detectFormat(input)
  return format === 'Unknown' ? 'DD' : format
}

// Submit-time parse with the selected format. If that fails while
// auto-detection succeeds, the fallback is reported. Options carry a signed-in
// user's precision preferences; without them the parser defaults apply.
export const submitHeroInput = (
  input: string,
  format: CoordinateFormat = formatHintFor(input),
  options?: PrecisionOptions
): ParseSubmittedResult =>
  parseWithFormatFallback(input.trim(), format, options)

export interface HeroSubmission {
  input: string
  format: CoordinateFormat
}

// The form converts again only once its input or format has changed since the
// last conversion; surrounding whitespace is not a change.
export const isUnchangedSubmission = (
  last: HeroSubmission,
  next: HeroSubmission
) => last.input.trim() === next.input.trim() && last.format === next.format

// A map pick becomes labeled input, so its keys keep it one reading.
export const formatMapPointInput = (point: LngLat) => {
  const { lat, lng } = point.wrap()
  return `lat: ${formatNumberPrecision(lat, 6, false)}, lng: ${formatNumberPrecision(lng, 6, false)}`
}

// The demo points' hand-written names. Other readings are named by a
// location lookup when there is one, and by their letter otherwise.
const placeFor = (lat: number, lng: number) =>
  [giza, alexandria].find(
    (point) =>
      Math.abs(point.lat - lat) < 0.005 && Math.abs(point.lng - lng) < 0.005
  )?.place

const toReading = (
  output: ConversionOutput,
  letter: HeroReading['letter'],
  utmConvention?: HeroReading['utmConvention']
): HeroReading => {
  const { lat, lng } = output.decimal
  const lngFirst = axisForOrder(output.order) === 'xy'
  const [first, second] = (lngFirst ? [lng, lat] : [lat, lng]).map((value) =>
    formatNumberPrecision(value, 6, false)
  )
  const place = placeFor(lat, lng)
  return {
    letter,
    // A second UTM location needs a distinct pin even with the same axis order.
    color: lngFirst || letter === 'B' ? 'blue' : 'lime',
    utmConvention,
    order: lngFirst ? 'Lng, Lat' : 'Lat, Lng',
    lat,
    lng,
    coordinate: `${first}, ${second}`,
    place: place ?? `Reading ${letter}`,
    named: place !== undefined,
    output
  }
}

// The primary reading is latitude first for axis ambiguity and hemisphere
// first for UTM. Both UTM coordinates display in latitude-first order.
export const readingsFor = ({
  parseResult
}: ParseSubmittedResult): HeroReading[] => {
  if ('error' in parseResult) return []
  if ('interpretations' in parseResult) {
    const [latLng, lngLat] = parseResult.interpretations
    return [toReading(latLng, 'A'), toReading(lngLat, 'B')]
  }
  if (parseResult.utmBandAlternative) {
    return [
      toReading(parseResult, 'A', 'Hemisphere S'),
      toReading(parseResult.utmBandAlternative, 'B', 'Band S (north)')
    ]
  }
  return [toReading(parseResult, 'A')]
}

// When the chosen format didn't fit and another was used instead: shown as
// a warning, apart from the footnote, so it catches the eye.
export const fallbackNote = ({
  parseResult,
  fallbackInfo
}: ParseSubmittedResult) =>
  fallbackInfo && !('error' in parseResult)
    ? `Couldn't read this as ${coordinateFormatLabels[fallbackInfo.selectedFormat]}, so it was read as ${coordinateFormatLabels[fallbackInfo.detectedFormat]}.`
    : null

// The footnote under the readings list: why there is one reading or two.
// After a fallback the warning already names the format read.
export const readingsNote = ({
  parseResult,
  fallbackInfo
}: ParseSubmittedResult) => {
  if ('error' in parseResult) return parseResult.error.message
  if ('interpretations' in parseResult) {
    return 'Both orders are in range, so both readings are plotted. Pick the one you meant.'
  }
  if (parseResult.utmBandAlternative) {
    return 'S can mean the southern hemisphere or latitude band S (32° to 40° N). Pick the location you meant.'
  }
  const lead = fallbackInfo
    ? ''
    : `Detected ${coordinateFormatLabels[parseResult.detectedFormat]}. `
  if (
    !parseResult.order &&
    ['DD', 'DDM', 'DMS'].includes(parseResult.detectedFormat) &&
    parseResult.decimal.lat === parseResult.decimal.lng
  ) {
    return `${lead}Both orders point to the same location.`
  }
  const order =
    parseResult.order === 'lat,lng'
      ? 'Read as latitude, longitude.'
      : parseResult.order === 'lng,lat'
        ? 'Read as longitude, latitude.'
        : 'Axis order does not apply, so there is one reading.'
  return `${lead}${order}`
}

// The 16 conversion rows in the given axis order, as the Flip button sets it.
// The pair formats come from the signed-in converter's rows, so both flip the
// same way, and Decimal Degrees is labelled with its order.
// A conversion row plus the axis badge the previous demo showed (Y, X / X, Y),
// so the order of each value is visible at a glance.
export type HeroRow = ConversionRow & { badge?: string }

// The extension's result groups: order-dependent pairs (what Flip swaps),
// grid references, geocodes, then geocentric and geometry forms. Read in
// sequence they are the previous demo's order, shared by the converter and
// the Formats table.
export const formatGroups = [
  ['DD', 'DDM', 'DMS', 'PDDM', 'PDMS'],
  ['UTM', 'MGRS', 'USNG'],
  ['GRID', 'GEO', 'PLUS', 'GARS', 'GEOREF'],
  ['ECEF', 'JSON', 'WKT']
]
const formatRowOrder = formatGroups.flat()

export const inFormatOrder = <Row extends ConversionRow>(rows: Row[]) =>
  [...rows].sort(
    (a, b) => formatRowOrder.indexOf(a.abbr) - formatRowOrder.indexOf(b.abbr)
  )

export const groupFormatRows = <Row extends ConversionRow>(rows: Row[]) =>
  formatGroups.map((abbrs) => rows.filter((row) => abbrs.includes(row.abbr)))

export const heroConversionRows = (
  output: ConversionOutput,
  axisOrder: AxisOrder,
  display: ConverterRowDisplay = defaultRowDisplay
): HeroRow[] => {
  const ordered = Object.fromEntries(
    buildConverterResultRows(output, axisOrder, display).map((row) => [
      row.label,
      row
    ])
  )
  const pairs: Record<string, ConverterResultRow> = {
    DD: ordered[
      axisOrder === 'yx' ? 'Latitude, Longitude' : 'Longitude, Latitude'
    ],
    DMS: ordered['Deg Min Sec (DMS)'],
    DDM: ordered['Deg Dec Min (DDM)'],
    PDDM: ordered['Packed DDM'],
    PDMS: ordered['Packed DMS'],
    ECEF: ordered['ECEF']
  }
  return inFormatOrder(buildConversionRows(output)).map((row) => {
    const pair = pairs[row.abbr]
    if (!pair) return row
    return {
      ...row,
      label: row.abbr === 'DD' ? pair.label : row.label,
      badge: pair.badge,
      value: pair.value
    }
  })
}

// Latitude, longitude and any altitude on their own, for pasting into
// separate fields, as in the extension. Always latitude first: Flip only
// reorders values that hold both.
export const heroAxisRows = (
  { decimal }: ConversionOutput,
  display: ConverterRowDisplay = defaultRowDisplay
): HeroRow[] => [
  {
    label: 'Latitude',
    abbr: 'LAT',
    badge: 'Y',
    value: formatNumberPrecision(
      decimal.lat,
      display.decimal,
      display.padDecimals
    )
  },
  {
    label: 'Longitude',
    abbr: 'LNG',
    badge: 'X',
    value: formatNumberPrecision(
      decimal.lng,
      display.decimal,
      display.padDecimals
    )
  },
  ...(decimal.altitude === undefined
    ? []
    : [
        {
          label: 'Altitude',
          abbr: 'ALT',
          badge: 'Z',
          value: String(decimal.altitude)
        }
      ])
]

// How the rows print numbers for a signed-in user's preferences: the decimal
// and ECEF precision the parser leaves to display, and decimal padding.
export const rowDisplayFor = ({
  padDecimals,
  ...preferences
}: CoordinatePreferences): ConverterRowDisplay => {
  const { decimal, ecef } = getEffectivePrecision(preferences)
  return { decimal, ecef, padDecimals }
}

// The conversion row for each output format a user can switch off.
export const outputFormatAbbrs: Record<OutputFormatKey, string> = {
  decimalDegrees: 'DD',
  ddm: 'DDM',
  packedDdm: 'PDDM',
  dms: 'DMS',
  packedDms: 'PDMS',
  utm: 'UTM',
  mgrs: 'MGRS',
  usng: 'USNG',
  maidenhead: 'GRID',
  geohash: 'GEO',
  plusCode: 'PLUS',
  gars: 'GARS',
  georef: 'GEOREF',
  ecef: 'ECEF',
  geojson: 'JSON',
  wkt: 'WKT'
}

export const visibleFormatRows = <Row extends ConversionRow>(
  rows: Row[],
  outputFormats: OutputFormatSettings
) => {
  const hidden = new Set(
    (Object.keys(outputFormatAbbrs) as OutputFormatKey[])
      .filter((key) => !outputFormats[key])
      .map((key) => outputFormatAbbrs[key])
  )
  return rows.filter((row) => !hidden.has(row.abbr))
}

// A submission as the workspace shows it: the input, its readings, and the
// notes about them. Building one never parses, so a stored parse result can
// be shown as it is.
export const convertedInputFrom = (
  input: string,
  submission: ParseSubmittedResult
) => ({
  input: input.trim(),
  readings: readingsFor(submission),
  note: readingsNote(submission),
  fallback: fallbackNote(submission)
})

export type ConvertedInput = ReturnType<typeof convertedInputFrom>

export interface AxisOrderState {
  preferred: AxisOrder
  order: AxisOrder
}

// Syncs the local flip toggle when the preferred axis order changes so live
// preference updates take effect immediately, while letting flips persist
// between preference changes.
export const syncAxisOrderState = (
  current: AxisOrderState,
  preferred: AxisOrder
): AxisOrderState =>
  current.preferred === preferred ? current : { preferred, order: preferred }

export const flipAxisOrderState = (
  current: AxisOrderState,
  preferred: AxisOrder
): AxisOrderState => {
  const synced = syncAxisOrderState(current, preferred)
  return { preferred, order: synced.order === 'yx' ? 'xy' : 'yx' }
}

// Preserves the active reading selection when preferences update the result for
// the same input; resets when the input changes or the index goes out of bounds.
export const nextReadingSelection = <
  T extends { input: string; readings: readonly unknown[] },
  F
>(
  current: { result: T; selected: number; focus: F | null },
  nextResult: T
) => {
  if (current.result === nextResult) return current
  if (
    current.result.input === nextResult.input &&
    current.selected < nextResult.readings.length
  ) {
    return { ...current, result: nextResult }
  }
  return { result: nextResult, selected: 0, focus: null }
}
