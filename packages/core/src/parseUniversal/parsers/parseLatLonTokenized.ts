/**
 * Tokenizer-based parser for lat/lon formats (DD/DDM/DMS + packed variants).
 *
 * Known divergences/improvements vs regex parser:
 * - Accepts direction-first DD inputs with swapped order like "W74.123 N40.123"
 *   and "E74.123 S40.123" that the regex DD parser does not interpret correctly.
 */

import { isValidCoordinate } from '../normalize'
import type {
  CoordinateFormat,
  CoordinateOrder,
  DecimalCoordinate,
  ParseError
} from '../types'

type Direction = 'N' | 'S' | 'E' | 'W'

type NumberToken = {
  raw: string
  value: number
  start: number
  end: number
}

const isSeparator = (char: string): boolean =>
  char === ' ' ||
  char === ',' ||
  char === '|' ||
  char === '/' ||
  char === '\\' ||
  char === '_' ||
  char === ':' ||
  char === ';'

const isDigit = (char: string): boolean => char >= '0' && char <= '9'

const isDirection = (char: string): char is Direction =>
  char === 'N' || char === 'S' || char === 'E' || char === 'W'

const parseNumberToken = (
  input: string,
  start: number
): { token: NumberToken; nextIndex: number } | null => {
  let i = start
  let hasDigits = false
  let hasDot = false
  let raw = ''

  if (input[i] === '+' || input[i] === '-') {
    raw += input[i]
    i += 1
  }

  while (i < input.length) {
    const ch = input[i]
    if (isDigit(ch)) {
      hasDigits = true
      raw += ch
      i += 1
      continue
    }
    if (ch === '.' && !hasDot) {
      hasDot = true
      raw += ch
      i += 1
      continue
    }
    break
  }

  if (!hasDigits) return null

  return {
    token: { raw, value: parseFloat(raw), start, end: i },
    nextIndex: i
  }
}

const extractNumbers = (input: string): NumberToken[] => {
  const numbers: NumberToken[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (isSeparator(ch)) {
      i += 1
      continue
    }
    const upper = ch.toUpperCase()
    if (isDirection(upper) || upper === '°' || upper === "'" || upper === '"') {
      i += 1
      continue
    }
    const parsed = parseNumberToken(input, i)
    if (parsed) {
      numbers.push(parsed.token)
      i = parsed.nextIndex
      continue
    }
    i += 1
  }
  return numbers
}

type DirectionToken = {
  dir: Direction
  index: number
}

const extractDirections = (input: string): DirectionToken[] => {
  const directions: DirectionToken[] = []
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i].toUpperCase()
    // Letters inside surrounding words such as "coordinates" are not axes.
    if (
      isDirection(ch) &&
      !/[a-z]/i.test(input[i - 1] ?? '') &&
      !/[a-z]/i.test(input[i + 1] ?? '')
    ) {
      directions.push({ dir: ch, index: i })
    }
  }
  return directions
}

const parsePackedDdmValue = (raw: string, isLat: boolean): number => {
  const [whole, fraction] = raw.split('.')
  const degreesLength = isLat ? 2 : whole.length > 4 ? 3 : 2
  const degrees = parseInt(whole.slice(0, degreesLength), 10)
  const minutesPart = `${whole.slice(degreesLength)}${fraction ? `.${fraction}` : ''}`
  const minutes = parseFloat(minutesPart)
  return degrees + minutes / 60
}

const parsePackedDmsValue = (raw: string, isLat: boolean): number => {
  const [whole, fraction] = raw.split('.')
  const degreesLength = isLat ? 2 : whole.length > 6 ? 3 : 2
  const degrees = parseInt(whole.slice(0, degreesLength), 10)
  const minutes = parseInt(whole.slice(degreesLength, degreesLength + 2), 10)
  const seconds = parseFloat(
    `${whole.slice(degreesLength + 2)}${fraction ? `.${fraction}` : ''}`
  )
  return degrees + minutes / 60 + seconds / 3600
}

const applyDirection = (value: number, direction?: Direction): number => {
  if (!direction) return value
  if (direction === 'S' || direction === 'W') {
    return -Math.abs(value)
  }
  return Math.abs(value)
}

const axisOfDirection = (direction?: Direction): 'NS' | 'EW' | undefined => {
  if (!direction) return undefined
  if (direction === 'N' || direction === 'S') return 'NS'
  return 'EW'
}

const distanceToRange = (index: number, start: number, end: number): number => {
  if (index < start) return start - index
  if (index > end) return index - end
  return 0
}

const assignDirectionsToGroups = (
  directions: DirectionToken[],
  group1Range: { start: number; end: number },
  group2Range: { start: number; end: number }
): { group1Dir?: Direction; group2Dir?: Direction } => {
  // With both axes labeled, uneven spacing cannot change their order.
  if (directions.length === 2) {
    return { group1Dir: directions[0].dir, group2Dir: directions[1].dir }
  }

  let group1Dir: Direction | undefined
  let group2Dir: Direction | undefined

  directions.forEach((direction) => {
    const dist1 = distanceToRange(
      direction.index,
      group1Range.start,
      group1Range.end
    )
    const dist2 = distanceToRange(
      direction.index,
      group2Range.start,
      group2Range.end
    )
    const isBetweenGroups =
      direction.index > group1Range.end && direction.index < group2Range.start

    let target: 1 | 2
    if (isBetweenGroups) {
      const axis = axisOfDirection(direction.dir)
      const group1Axis = axisOfDirection(group1Dir)
      const group2Axis = axisOfDirection(group2Dir)

      if (group1Axis && group1Axis !== axis && !group2Dir) {
        target = 2
      } else if (group2Axis && group2Axis !== axis && !group1Dir) {
        target = 1
      } else if (dist1 < dist2) {
        target = 1
      } else if (dist2 < dist1) {
        target = 2
      } else {
        target = group1Dir ? 2 : 1
      }
    } else if (dist1 < dist2) {
      target = 1
    } else if (dist2 < dist1) {
      target = 2
    } else {
      target = group1Dir ? 2 : 1
    }

    if (target === 1) {
      if (!group1Dir) {
        group1Dir = direction.dir
      } else if (!group2Dir) {
        group2Dir = direction.dir
      }
      return
    }

    if (!group2Dir) {
      group2Dir = direction.dir
    } else if (!group1Dir) {
      group1Dir = direction.dir
    }
  })

  return { group1Dir, group2Dir }
}

const orderFromGroupDirections = (
  group1Dir?: Direction,
  group2Dir?: Direction
): CoordinateOrder | undefined => {
  const group1Axis = axisOfDirection(group1Dir)
  const group2Axis = axisOfDirection(group2Dir)

  if (group1Axis && group2Axis) {
    if (group1Axis === 'NS' && group2Axis === 'EW') return 'lat,lng'
    if (group1Axis === 'EW' && group2Axis === 'NS') return 'lng,lat'
  }

  if (group1Axis === 'NS') return 'lat,lng'
  if (group1Axis === 'EW') return 'lng,lat'
  if (group2Axis === 'NS') return 'lng,lat'
  if (group2Axis === 'EW') return 'lat,lng'

  return undefined
}

export type LatLonAxisFormat = Extract<
  CoordinateFormat,
  'DD' | 'DDM' | 'DMS' | 'DDM_PACKED' | 'DMS_PACKED'
>

/**
 * Parse one latitude or longitude value on its own, such as the value of a
 * labeled `lat:` field. Takes normalized input in DD, DDM, DMS, or packed
 * DDM/DMS. At most one direction letter is allowed, before or after the value;
 * it must belong to the axis and wins over a minus sign. Packed values need the
 * letter. Returns null for anything else. Does not check the range.
 */
export function parseLatLonAxisValue(
  input: string,
  axis: 'lat' | 'lng'
): { format: LatLonAxisFormat; value: number } | null {
  const match = input.match(/^([NSEW])?\s*([^NSEW]*?)\s*([NSEW])?$/i)
  if (!match || (match[1] && match[3])) return null

  const direction = (match[1] ?? match[3])?.toUpperCase() as
    | Direction
    | undefined
  if (
    direction &&
    axisOfDirection(direction) !== (axis === 'lat' ? 'NS' : 'EW')
  ) {
    return null
  }

  const body = match[2]
  const isLat = axis === 'lat'

  if (direction && /^\d{4,5}(?:\.\d+)?$/.test(body)) {
    return {
      format: 'DDM_PACKED',
      value: applyDirection(parsePackedDdmValue(body, isLat), direction)
    }
  }
  if (direction && /^\d{6,8}(?:\.\d+)?$/.test(body)) {
    return {
      format: 'DMS_PACKED',
      value: applyDirection(parsePackedDmsValue(body, isLat), direction)
    }
  }

  if (!/^[+-]?[\d.][\d.\s°'"]*$/.test(body)) return null

  const numbers = extractNumbers(body)
  const formats: LatLonAxisFormat[] = ['DD', 'DDM', 'DMS']
  const format = formats[numbers.length - 1]
  if (!format) return null

  const sign = numbers[0].raw.startsWith('-') ? -1 : 1
  const abs = numbers.reduce(
    (total, part, index) => total + Math.abs(part.value) / 60 ** index,
    0
  )

  return { format, value: applyDirection(sign * abs, direction) }
}

export function parseLatLonTokenized(
  input: string,
  format: LatLonAxisFormat
):
  | { coordinate: DecimalCoordinate; order?: CoordinateOrder }
  | { error: ParseError } {
  const numbers = extractNumbers(input)

  const perCoord = format === 'DDM' ? 2 : format === 'DMS' ? 3 : 1

  const expectedWithoutAltitude = perCoord * 2
  const expectedWithAltitude = expectedWithoutAltitude + 1

  if (
    numbers.length !== expectedWithoutAltitude &&
    numbers.length !== expectedWithAltitude
  ) {
    return {
      error: {
        code: 'INVALID_FORMAT',
        message: 'Format not detected'
      }
    }
  }

  const altitude =
    numbers.length === expectedWithAltitude
      ? numbers[expectedWithAltitude - 1].value
      : undefined

  const coord1Numbers = numbers.slice(0, perCoord)
  const coord2Numbers = numbers.slice(perCoord, perCoord * 2)
  const group1Range = {
    start: coord1Numbers[0].start,
    end: coord1Numbers[coord1Numbers.length - 1].end
  }
  const group2Range = {
    start: coord2Numbers[0].start,
    end: coord2Numbers[coord2Numbers.length - 1].end
  }
  const directions = extractDirections(input)
  const { group1Dir, group2Dir } = assignDirectionsToGroups(
    directions,
    group1Range,
    group2Range
  )

  const toSignedDecimal = (parts: NumberToken[], isLat: boolean): number => {
    const sign = parts[0].raw.startsWith('-') ? -1 : 1
    const abs = parts.map((part) => Math.abs(part.value))

    if (format === 'DD') return sign * abs[0]
    if (format === 'DDM') return sign * (abs[0] + abs[1] / 60)
    if (format === 'DMS') return sign * (abs[0] + abs[1] / 60 + abs[2] / 3600)
    if (format === 'DDM_PACKED') {
      return sign * parsePackedDdmValue(parts[0].raw, isLat)
    }
    if (format === 'DMS_PACKED') {
      return sign * parsePackedDmsValue(parts[0].raw, isLat)
    }
    return sign * abs[0]
  }

  const order = orderFromGroupDirections(group1Dir, group2Dir)
  const coord1IsLat = order !== 'lng,lat'
  const coord2IsLat = !coord1IsLat

  const coord1 = applyDirection(
    toSignedDecimal(coord1Numbers, coord1IsLat),
    group1Dir
  )
  const coord2 = applyDirection(
    toSignedDecimal(coord2Numbers, coord2IsLat),
    group2Dir
  )

  const lat = coord1IsLat ? coord1 : coord2
  const lng = coord1IsLat ? coord2 : coord1
  const valid = isValidCoordinate(lat, lng)
  const canSwap = !order && isValidCoordinate(lng, lat)

  if (valid) {
    return {
      coordinate: { lat, lng, altitude },
      order: canSwap ? undefined : (order ?? 'lat,lng')
    }
  }
  if (canSwap) {
    return { coordinate: { lat: lng, lng: lat, altitude }, order: 'lng,lat' }
  }

  return {
    error: {
      code: 'OUT_OF_RANGE',
      message: `Latitude must be between -90 and 90, longitude between -180 and 180. Got: ${lat}, ${lng}`
    }
  }
}
