/**
 * Convert decimal degrees to GEOREF format
 */

export function toGEOREF(lat: number, lng: number): string {
  // Skip 'I' and 'O' in alphabet
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  
  // Adjust coordinates to start from -180, -90
  const adjustedLng = lng + 180
  const adjustedLat = lat + 90
  
  // 15° cells
  const lngCell1 = Math.floor(adjustedLng / 15)
  const latCell1 = Math.floor(adjustedLat / 15)
  
  // 1° subcells within 15° cells
  const lngRemainder1 = adjustedLng - lngCell1 * 15
  const latRemainder1 = adjustedLat - latCell1 * 15
  const lngCell2 = Math.floor(lngRemainder1)
  const latCell2 = Math.floor(latRemainder1)
  
  // Minutes within 1° subcells
  const lngRemainder2 = lngRemainder1 - lngCell2
  const latRemainder2 = latRemainder1 - latCell2
  const lngMinutes = Math.floor(lngRemainder2 * 60)
  const latMinutes = Math.floor(latRemainder2 * 60)
  
  // Decimal minutes (hundredths)
  const lngDecimals = Math.floor((lngRemainder2 * 60 - lngMinutes) * 100)
  const latDecimals = Math.floor((latRemainder2 * 60 - latMinutes) * 100)
  
  // Build GEOREF string
  let georef = ''
  georef += alphabet[lngCell1]
  georef += alphabet[latCell1]
  georef += alphabet[lngCell2]
  georef += alphabet[latCell2]
  georef += lngMinutes.toString().padStart(2, '0')
  georef += latMinutes.toString().padStart(2, '0')
  georef += lngDecimals.toString().padStart(2, '0')
  georef += latDecimals.toString().padStart(2, '0')
  
  return georef
}
