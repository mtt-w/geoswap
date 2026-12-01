// Hemisphere labels keep a decimal-degree point unambiguous.
export const mapPointCoordinate = (longitude: number, latitude: number) => {
  const wrapped = ((((longitude + 180) % 360) + 360) % 360) - 180
  const rounded = (value: number) => Number(value.toFixed(6))
  const lat = rounded(latitude)
  const lng = rounded(wrapped)
  return `${Math.abs(lat)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng)}° ${lng < 0 ? 'W' : 'E'}`
}
