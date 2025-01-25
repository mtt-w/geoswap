/**
 * Converts from degree to DMS
 * - Corodinate System: **Geodetic**
 * - Format: **DMS**
 */
export const degreesToDMS = (
  coordinate: number,
  type: 'lat' | 'latitude' | 'lng' | 'long' | 'longitude'
): string => {
  const absolute = Math.abs(coordinate)
  const degrees = Math.floor(absolute)
  const minutesNotTruncated = (absolute - degrees) * 60
  const minutes = Math.floor(minutesNotTruncated)
  const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(3)

  const direction =
    type === 'lat' || type === 'latitude'
      ? coordinate >= 0
        ? 'N'
        : 'S'
      : coordinate >= 0
        ? 'E'
        : 'W'

  return `${degrees}° ${minutes}' ${seconds}" ${direction}`
}
