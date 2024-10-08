export type Coordinates = {
  latitude: number
  longitude: number
}

export type CoordinatesPair = {
  latLng?: Coordinates
  lngLat?: Coordinates
}

export type ValidationResult = {
  isValid: boolean
  message: string
  coordinates: CoordinatesPair
  elevation?: string | null
}

export const validateCoordinates = (input: string): ValidationResult => {
  // 1. Check if input is empty
  if (!input.trim()) {
    return { isValid: false, message: 'Input is empty', coordinates: {} }
  }

  // 2. Split input into parts
  const parts = input
    .trim()
    .split(/\s*[,|\s]\s*/)
    .filter((part) => part !== '')

  // 3. Check if less than two coordinates
  if (parts.length < 2) {
    return {
      isValid: false,
      message: 'Please provide two coordinate values.',
      coordinates: {}
    }
  }

  const hasElevation = parts.length === 3 ? parts[2] : null

  // 4. Check if more than three coordinates
  if (parts.length > 3) {
    return {
      isValid: false,
      message: 'Too many coordinates values provided.',
      coordinates: {}
    }
  }

  // 5. Attempt to parse coordinates
  const coord1 = Number(parts[0])
  const coord2 = Number(parts[1])

  // 6. Check if coordinate isNaN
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

  // 7. Create possible coordinate pairs (lat,lng) and (lng,lat)
  const possibleCoords: CoordinatesPair = {
    latLng: { latitude: coord1, longitude: coord2 },
    lngLat: { latitude: coord2, longitude: coord1 }
  }

  // 8. Validate each possible coordinate pair
  const validCoordinates: { [key: string]: Coordinates } = {}

  for (const key in possibleCoords) {
    if (possibleCoords.hasOwnProperty(key)) {
      const { latitude, longitude } = possibleCoords[key]

      const isValidLatitude = latitude >= -90 && latitude <= 90
      const isValidLongitude = longitude >= -180 && longitude <= 180

      if (isValidLatitude && isValidLongitude) {
        validCoordinates[key] = possibleCoords[key]
      }
    }
  }

  // 9. Return results based on validation
  if (Object.keys(validCoordinates).length === 0) {
    return {
      isValid: false,
      message: 'Invalid coordinates provided.',
      coordinates: {}
    }
  }

  return {
    isValid: true,
    message: 'Valid coordinates found.',
    coordinates: validCoordinates,
    elevation: hasElevation
  }
}
