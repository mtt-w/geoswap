import {
  buildConverterResultRows,
  type AxisOrder,
  type ConverterResultRow
} from '@/components/converter/conversionRows'
import { alexandria, demoPresets, giza } from '@/components/landing/data'
import {
  axisForOrder,
  buildConversionRows,
  coordinateFormatLabels,
  detectFormat,
  formatNumberPrecision,
  parseWithFormatFallback
} from '@geoswap/core'
import type {
  ConversionOutput,
  ConversionRow,
  CoordinateFormat,
  ParseSubmittedResult
} from '@geoswap/core'
import type { LngLat } from 'maplibre-gl'

export interface HeroReading {
  letter: 'A' | 'B'
  color: 'blue' | 'lime'
  order: 'Lat, Lng' | 'Lng, Lat'
  lat: number
  lng: number
  // Display coordinate in the reading's own order, so it matches the input.
  coordinate: string
  place: string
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
// auto-detection succeeds, the fallback is reported.
export const submitHeroInput = (
  input: string,
  format: CoordinateFormat = formatHintFor(input)
): ParseSubmittedResult => parseWithFormatFallback(input.trim(), format)

const formatHemisphere = (
  value: number,
  positive: 'N' | 'E',
  negative: 'S' | 'W'
) => {
  const degrees = formatNumberPrecision(value, 6, false)
  return degrees.startsWith('-')
    ? `${degrees.slice(1)}° ${negative}`
    : `${degrees}° ${positive}`
}

// Hemisphere letters preserve the map's axis order when this input is parsed.
export const formatMapPointInput = (point: LngLat) => {
  const { lat, lng } = point.wrap()
  // Keep the existing west spelling for exact antimeridian picks.
  const longitude = lng === 180 ? -180 : lng
  return `${formatHemisphere(lat, 'N', 'S')}, ${formatHemisphere(longitude, 'E', 'W')}`
}

// No reverse geocoder here (that's Pro), so only the demo points get a name.
const placeFor = (lat: number, lng: number) =>
  [giza, alexandria].find(
    (point) =>
      Math.abs(point.lat - lat) < 0.005 && Math.abs(point.lng - lng) < 0.005
  )?.place

const toReading = (
  output: ConversionOutput,
  letter: HeroReading['letter']
): HeroReading => {
  const { lat, lng } = output.decimal
  const lngFirst = axisForOrder(output.order) === 'xy'
  const [first, second] = (lngFirst ? [lng, lat] : [lat, lng]).map((value) =>
    formatNumberPrecision(value, 6, false)
  )
  return {
    letter,
    // Lat, Lng (Y, X) readings are lime and Lng, Lat (X, Y) blue, matching
    // the axis chips everywhere else.
    color: lngFirst ? 'blue' : 'lime',
    order: lngFirst ? 'Lng, Lat' : 'Lat, Lng',
    lat,
    lng,
    coordinate: `${first}, ${second}`,
    place: placeFor(lat, lng) ?? `Reading ${letter}`,
    output
  }
}

// Reading A is the latitude-first interpretation; an ambiguous input adds the
// longitude-first one as reading B.
export const readingsFor = ({
  parseResult
}: ParseSubmittedResult): HeroReading[] => {
  if ('error' in parseResult) return []
  if ('interpretations' in parseResult) {
    const [latLng, lngLat] = parseResult.interpretations
    return [toReading(latLng, 'A'), toReading(lngLat, 'B')]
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
  const lead = fallbackInfo
    ? ''
    : `Detected ${coordinateFormatLabels[parseResult.detectedFormat]}. `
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
  axisOrder: AxisOrder
): HeroRow[] => {
  const ordered = Object.fromEntries(
    buildConverterResultRows(output, axisOrder).map((row) => [row.label, row])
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

// Latitude and longitude on their own, for pasting into separate fields.
// Always latitude first: Flip only reorders values that hold both.
export const heroAxisRows = ({ decimal }: ConversionOutput): HeroRow[] => [
  {
    label: 'Latitude',
    abbr: 'LAT',
    badge: 'Y',
    value: formatNumberPrecision(decimal.lat, 6, false)
  },
  {
    label: 'Longitude',
    abbr: 'LNG',
    badge: 'X',
    value: formatNumberPrecision(decimal.lng, 6, false)
  }
]
