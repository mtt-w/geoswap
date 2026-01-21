export type Coordinates = {
  latitude: number
  longitude: number
}

export type CoordinatesPair = {
  latLng?: Coordinates
  lngLat?: Coordinates
  [key: string]: Coordinates | undefined
}

export type ValidationResult = {
  isValid?: boolean
  message?: string
  coordinates?: CoordinatesPair
  elevation?: string | null
  submittedTrim?: string
  submittedRaw?: string
}

export const validateCoordinates = (input: string): ValidationResult => {
  console.log({ input })
  if (input === undefined || !input.trim()) {
    return { isValid: false, message: 'Input is empty', coordinates: {} }
  }

  // removes degrees symbol
  console.log(11)
  const sanitizedInput = input.replace(/\u00B0/g, '')

  const parts = sanitizedInput
    .trim()
    .split(/[\/\\|,\s]+/)
    .filter((part) => part !== '')

  if (parts.length < 2) {
    return {
      isValid: false,
      message: 'Please provide two coordinate values.',
      coordinates: {}
    }
  }

  const hasElevation = parts.length === 3 ? parts[2] : null

  if (parts.length > 3) {
    return {
      isValid: false,
      message: 'Too many coordinates values provided.',
      coordinates: {}
    }
  }

  // parseFloat around the number conversion allows the truncate to work without adding zeros to #'s with less decimals
  const coord1 = parseFloat(Number(parts[0]).toFixed(6))
  const coord2 = parseFloat(Number(parts[1]).toFixed(6))

  const invalidParts = []
  if (isNaN(coord1) || coord1 > 180 || coord1 < -180)
    invalidParts.push(`"${parts[0]}"`)
  if (isNaN(coord2) || coord2 > 180 || coord2 < -180)
    invalidParts.push(`"${parts[1]}"`)

  if (invalidParts.length > 0) {
    const message =
      invalidParts.length === 1
        ? `${invalidParts[0]} is an invalid coordinate.`
        : `${invalidParts.join(' and ')} are both invalid coordinates.`
    return {
      isValid: false,
      message,
      coordinates: {}
    }
  }

  const possibleCoords: CoordinatesPair = {
    latLng: { latitude: coord1, longitude: coord2 },
    lngLat: { latitude: coord2, longitude: coord1 }
  }

  const validCoordinates: { [key: string]: Coordinates } = {}

  for (const key in possibleCoords) {
    if (possibleCoords.hasOwnProperty(key)) {
      const coords = possibleCoords[key]
      if (!coords) continue

      const { latitude, longitude } = coords

      const isValidLatitude = latitude >= -90 && latitude <= 90
      const isValidLongitude = longitude >= -180 && longitude <= 180

      if (isValidLatitude && isValidLongitude) {
        validCoordinates[key] = coords
      }
    }
  }

  if (Object.keys(validCoordinates).length === 0) {
    return {
      isValid: false,
      message: 'Invalid coordinates provided.',
      coordinates: {},
      elevation: null,
      submittedTrim: undefined
    }
  }

  return {
    isValid: true,
    message: 'Valid coordinates found.',
    coordinates: validCoordinates,
    elevation: hasElevation,
    submittedTrim: `${coord1}, ${coord2}`,
    submittedRaw: input
  }
}
