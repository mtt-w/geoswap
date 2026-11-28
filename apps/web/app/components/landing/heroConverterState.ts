import { alexandria, demoPresets, giza } from '@/components/landing/data'
import {
  axisForOrder,
  coordinateFormatLabels,
  detectFormat,
  formatNumberPrecision,
  parseWithFormatFallback
} from '@geoswap/core'
import type {
  ConversionOutput,
  CoordinateFormat,
  ParseSubmittedResult
} from '@geoswap/core'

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
    color: letter === 'A' ? 'blue' : 'lime',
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

// The footnote under the readings list: why there is one reading or two.
export const readingsNote = ({
  parseResult,
  fallbackInfo
}: ParseSubmittedResult) => {
  if ('error' in parseResult) return parseResult.error.message
  const fallback = fallbackInfo
    ? `Couldn't read this as ${coordinateFormatLabels[fallbackInfo.selectedFormat]}, so it was read as ${coordinateFormatLabels[fallbackInfo.detectedFormat]}. `
    : ''
  if ('interpretations' in parseResult) {
    return `${fallback}Both orders are in range, so both readings are plotted. Pick the one you meant.`
  }
  const lead =
    fallback ||
    `Detected ${coordinateFormatLabels[parseResult.detectedFormat]}. `
  const order =
    parseResult.order === 'lat,lng'
      ? 'Read as latitude, longitude.'
      : parseResult.order === 'lng,lat'
        ? 'Read as longitude, latitude.'
        : 'Axis order does not apply, so there is one reading.'
  return `${lead}${order}`
}
