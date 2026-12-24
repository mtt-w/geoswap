import { isValidCoordinate } from '../normalize'
import type { DecimalCoordinate, ParseError } from '../types'

// RFC 5870 WGS 84 positions. Uncertainty is metadata, never altitude.
const geoUri =
  /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,(-?\d+(?:\.\d+)?))?(?:;crs=wgs84)?(?:;u=\d+(?:\.\d+)?)?$/i
const mapPair = /^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/

function mapCoordinates(input: string): RegExpMatchArray | null {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    return null
  }
  if (url.username || url.password || url.port) return null

  const { hostname, pathname, searchParams } = url
  const apple = hostname === 'maps.apple.com'
  const google =
    hostname === 'maps.google.com' ||
    (['www.google.com', 'google.com'].includes(hostname) &&
      /^\/maps(?:\/|$)/.test(pathname))
  if (!apple && !google) return null

  // A directions URL can have several destinations and an unrelated map center.
  if (/(?:^|\/)(?:dir|directions)(?:\/|$)/.test(pathname)) return null

  const keys = apple
    ? ['coordinate', 'll', 'center', 'q']
    : ['q', 'query', 'll', 'center']
  const fields = keys.map((key) => searchParams.getAll(key))
  if (fields.some((values) => values.length > 1)) return null
  const candidates = fields.flat()
  if (candidates.length > 0) {
    // Apple allows a text label in q alongside ll.
    const pairs = candidates
      .map((value) => value.trim().match(mapPair))
      .filter((match) => match !== null)
    return pairs.length === 1 ? pairs[0] : null
  }

  if (!google) return null

  // A shared Google place link may include a viewport as well as the pin.
  const pins = [
    ...pathname.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=!|\/|$)/g)
  ]
  if (pins.length > 0) return pins.length === 1 ? pins[0] : null
  return pathname.match(
    /^\/maps\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,\d+(?:\.\d+)?[zm])?(?:\/|$)/
  )
}

type CoordinateLink = {
  detectedFormat: 'DD'
  order: 'lat,lng'
  coordinate: DecimalCoordinate
}

// Read links locally, before punctuation normalization or the loose lat/lon
// tokenizer can pick up numbers in a URL, percent escapes or zoom levels.
export function parseCoordinateLink(
  input: string
): CoordinateLink | { error: ParseError } | null {
  const value = input.trim()
  if (!/^(?:geo:|https?:|[a-z][a-z0-9+.-]*:\/\/)/i.test(value)) return null

  const match = /^https?:\/\//i.test(value)
    ? mapCoordinates(value)
    : value.match(geoUri)
  if (!match) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message:
          'Expected a geo: URI or a Google Maps or Apple Maps link with a single coordinate pair.'
      }
    }
  }

  const lat = Number(match[1])
  const lng = Number(match[2])
  const altitude = match[3] === undefined ? undefined : Number(match[3])
  if (
    !isValidCoordinate(lat, lng) ||
    (altitude !== undefined && !Number.isFinite(altitude))
  ) {
    return {
      error: {
        code: 'OUT_OF_RANGE',
        message:
          'The latitude, longitude or altitude in the link is out of range.'
      }
    }
  }
  return {
    detectedFormat: 'DD',
    order: 'lat,lng',
    coordinate: { lat, lng, altitude }
  }
}
