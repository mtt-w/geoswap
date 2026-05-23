/**
 * Open Location Code (Plus Code) encode/decode helpers.
 *
 * Based on Google's Open Location Code reference algorithm:
 * https://github.com/google/open-location-code
 */

const SEPARATOR = '+'
const SEPARATOR_POSITION = 8
const PADDING_CHARACTER = '0'
const CODE_ALPHABET = '23456789CFGHJMPQRVWX'
const ENCODING_BASE = CODE_ALPHABET.length
const LATITUDE_MAX = 90
const LONGITUDE_MAX = 180
const MIN_DIGIT_COUNT = 2
const MAX_DIGIT_COUNT = 15
const PAIR_CODE_LENGTH = 10
const PAIR_FIRST_PLACE_VALUE = Math.pow(ENCODING_BASE, PAIR_CODE_LENGTH / 2 - 1)
const PAIR_PRECISION = Math.pow(ENCODING_BASE, 3)
const GRID_CODE_LENGTH = MAX_DIGIT_COUNT - PAIR_CODE_LENGTH
const GRID_COLUMNS = 4
const GRID_ROWS = 5
const GRID_LAT_FIRST_PLACE_VALUE = Math.pow(GRID_ROWS, GRID_CODE_LENGTH - 1)
const GRID_LNG_FIRST_PLACE_VALUE = Math.pow(GRID_COLUMNS, GRID_CODE_LENGTH - 1)
const FINAL_LAT_PRECISION =
  PAIR_PRECISION * Math.pow(GRID_ROWS, GRID_CODE_LENGTH)
const FINAL_LNG_PRECISION =
  PAIR_PRECISION * Math.pow(GRID_COLUMNS, GRID_CODE_LENGTH)

export interface OpenLocationCodeArea {
  latitudeLo: number
  longitudeLo: number
  latitudeHi: number
  longitudeHi: number
  latitudeCenter: number
  longitudeCenter: number
  codeLength: number
}

const normalizeCode = (code: string): string => code.toUpperCase()

const normalizeLongitude = (longitude: number): number => {
  let normalized = longitude

  while (normalized < -LONGITUDE_MAX) {
    normalized += LONGITUDE_MAX * 2
  }

  while (normalized >= LONGITUDE_MAX) {
    normalized -= LONGITUDE_MAX * 2
  }

  return normalized
}

export function isValidOpenLocationCode(code: string): boolean {
  if (!code) return false

  const normalized = normalizeCode(code)
  const separatorIndex = normalized.indexOf(SEPARATOR)

  if (
    separatorIndex === -1 ||
    separatorIndex !== normalized.lastIndexOf(SEPARATOR) ||
    normalized.length === 1 ||
    separatorIndex > SEPARATOR_POSITION ||
    separatorIndex % 2 === 1
  ) {
    return false
  }

  const paddingIndex = normalized.indexOf(PADDING_CHARACTER)

  if (paddingIndex > -1) {
    const paddingGroups = normalized.match(/0+/g) ?? []
    const paddingGroup = paddingGroups[0]

    if (
      separatorIndex < SEPARATOR_POSITION ||
      paddingIndex === 0 ||
      paddingIndex % 2 === 1 ||
      paddingGroups.length > 1 ||
      !paddingGroup ||
      paddingGroup.length % 2 === 1 ||
      paddingGroup.length > SEPARATOR_POSITION - MIN_DIGIT_COUNT ||
      normalized.at(-1) !== SEPARATOR
    ) {
      return false
    }
  }

  if (normalized.length - separatorIndex - 1 === 1) {
    return false
  }

  const codeDigits = normalized
    .replaceAll(SEPARATOR, '')
    .replaceAll(PADDING_CHARACTER, '')

  return [...codeDigits].every((character) => CODE_ALPHABET.includes(character))
}

export function isShortOpenLocationCode(code: string): boolean {
  if (!isValidOpenLocationCode(code)) return false

  return code.indexOf(SEPARATOR) < SEPARATOR_POSITION
}

export function isFullOpenLocationCode(code: string): boolean {
  if (!isValidOpenLocationCode(code) || isShortOpenLocationCode(code)) {
    return false
  }

  const normalized = normalizeCode(code)
  const firstLatValue =
    CODE_ALPHABET.indexOf(normalized.charAt(0)) * ENCODING_BASE
  const firstLngValue =
    CODE_ALPHABET.indexOf(normalized.charAt(1)) * ENCODING_BASE

  return firstLatValue < LATITUDE_MAX * 2 && firstLngValue < LONGITUDE_MAX * 2
}

const locationToIntegers = (
  latitude: number,
  longitude: number
): [number, number] => {
  let latVal =
    Math.floor(latitude * FINAL_LAT_PRECISION) +
    LATITUDE_MAX * FINAL_LAT_PRECISION
  let lngVal =
    Math.floor(normalizeLongitude(longitude) * FINAL_LNG_PRECISION) +
    LONGITUDE_MAX * FINAL_LNG_PRECISION

  if (latVal < 0) {
    latVal = 0
  } else if (latVal >= 2 * LATITUDE_MAX * FINAL_LAT_PRECISION) {
    latVal = 2 * LATITUDE_MAX * FINAL_LAT_PRECISION - 1
  }

  if (lngVal < 0) {
    lngVal =
      (lngVal % (2 * LONGITUDE_MAX * FINAL_LNG_PRECISION)) +
      2 * LONGITUDE_MAX * FINAL_LNG_PRECISION
  } else if (lngVal >= 2 * LONGITUDE_MAX * FINAL_LNG_PRECISION) {
    lngVal = lngVal % (2 * LONGITUDE_MAX * FINAL_LNG_PRECISION)
  }

  return [latVal, lngVal]
}

const encodeIntegers = (
  latitudeInteger: number,
  longitudeInteger: number,
  requestedLength = PAIR_CODE_LENGTH
): string => {
  const codeLength = Math.min(MAX_DIGIT_COUNT, requestedLength)

  if (
    codeLength < MIN_DIGIT_COUNT ||
    (codeLength < PAIR_CODE_LENGTH && codeLength % 2 === 1)
  ) {
    throw new Error('Invalid Open Location Code length')
  }

  let latInt = latitudeInteger
  let lngInt = longitudeInteger
  const code = new Array<string>(MAX_DIGIT_COUNT + 1).fill('')
  code[SEPARATOR_POSITION] = SEPARATOR

  if (codeLength > PAIR_CODE_LENGTH) {
    for (let i = GRID_CODE_LENGTH; i >= 1; i -= 1) {
      const latDigit = latInt % GRID_ROWS
      const lngDigit = lngInt % GRID_COLUMNS
      const alphabetIndex = latDigit * GRID_COLUMNS + lngDigit
      code[SEPARATOR_POSITION + 2 + i] = CODE_ALPHABET.charAt(alphabetIndex)
      latInt = Math.floor(latInt / GRID_ROWS)
      lngInt = Math.floor(lngInt / GRID_COLUMNS)
    }
  } else {
    latInt = Math.floor(latInt / Math.pow(GRID_ROWS, GRID_CODE_LENGTH))
    lngInt = Math.floor(lngInt / Math.pow(GRID_COLUMNS, GRID_CODE_LENGTH))
  }

  code[SEPARATOR_POSITION + 1] = CODE_ALPHABET.charAt(latInt % ENCODING_BASE)
  code[SEPARATOR_POSITION + 2] = CODE_ALPHABET.charAt(lngInt % ENCODING_BASE)
  latInt = Math.floor(latInt / ENCODING_BASE)
  lngInt = Math.floor(lngInt / ENCODING_BASE)

  for (let i = PAIR_CODE_LENGTH / 2 + 1; i >= 0; i -= 2) {
    code[i] = CODE_ALPHABET.charAt(latInt % ENCODING_BASE)
    code[i + 1] = CODE_ALPHABET.charAt(lngInt % ENCODING_BASE)
    latInt = Math.floor(latInt / ENCODING_BASE)
    lngInt = Math.floor(lngInt / ENCODING_BASE)
  }

  if (codeLength >= SEPARATOR_POSITION) {
    return code.slice(0, codeLength + 1).join('')
  }

  return (
    code.slice(0, codeLength).join('') +
    PADDING_CHARACTER.repeat(SEPARATOR_POSITION - codeLength) +
    SEPARATOR
  )
}

export function encodeOpenLocationCode(
  latitude: number,
  longitude: number,
  codeLength = PAIR_CODE_LENGTH
): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Latitude and longitude must be finite numbers')
  }

  return encodeIntegers(...locationToIntegers(latitude, longitude), codeLength)
}

export function decodeOpenLocationCode(code: string): OpenLocationCodeArea {
  if (!isFullOpenLocationCode(code)) {
    throw new Error('Open Location Code must be a valid full code')
  }

  const codeDigits = normalizeCode(code)
    .replace(SEPARATOR, '')
    .replaceAll(PADDING_CHARACTER, '')

  let normalLat = -LATITUDE_MAX * PAIR_PRECISION
  let normalLng = -LONGITUDE_MAX * PAIR_PRECISION
  let gridLat = 0
  let gridLng = 0
  let digits = Math.min(codeDigits.length, PAIR_CODE_LENGTH)
  let placeValue = PAIR_FIRST_PLACE_VALUE

  for (let i = 0; i < digits; i += 2) {
    normalLat += CODE_ALPHABET.indexOf(codeDigits.charAt(i)) * placeValue
    normalLng += CODE_ALPHABET.indexOf(codeDigits.charAt(i + 1)) * placeValue

    if (i < digits - 2) {
      placeValue /= ENCODING_BASE
    }
  }

  let latPrecision = placeValue / PAIR_PRECISION
  let lngPrecision = placeValue / PAIR_PRECISION

  if (codeDigits.length > PAIR_CODE_LENGTH) {
    let rowPlaceValue = GRID_LAT_FIRST_PLACE_VALUE
    let columnPlaceValue = GRID_LNG_FIRST_PLACE_VALUE
    digits = Math.min(codeDigits.length, MAX_DIGIT_COUNT)

    for (let i = PAIR_CODE_LENGTH; i < digits; i += 1) {
      const digitValue = CODE_ALPHABET.indexOf(codeDigits.charAt(i))
      const row = Math.floor(digitValue / GRID_COLUMNS)
      const column = digitValue % GRID_COLUMNS

      gridLat += row * rowPlaceValue
      gridLng += column * columnPlaceValue

      if (i < digits - 1) {
        rowPlaceValue /= GRID_ROWS
        columnPlaceValue /= GRID_COLUMNS
      }
    }

    latPrecision = rowPlaceValue / FINAL_LAT_PRECISION
    lngPrecision = columnPlaceValue / FINAL_LNG_PRECISION
  }

  const latitudeLo = normalLat / PAIR_PRECISION + gridLat / FINAL_LAT_PRECISION
  const longitudeLo = normalLng / PAIR_PRECISION + gridLng / FINAL_LNG_PRECISION
  const latitudeHi = latitudeLo + latPrecision
  const longitudeHi = longitudeLo + lngPrecision

  return {
    latitudeLo,
    longitudeLo,
    latitudeHi,
    longitudeHi,
    latitudeCenter: Math.min(
      latitudeLo + (latitudeHi - latitudeLo) / 2,
      LATITUDE_MAX
    ),
    longitudeCenter: Math.min(
      longitudeLo + (longitudeHi - longitudeLo) / 2,
      LONGITUDE_MAX
    ),
    codeLength: Math.min(codeDigits.length, MAX_DIGIT_COUNT)
  }
}
