export const formatNumberPrecision = (
  value: number,
  precision: number,
  padDecimals: boolean
): string => {
  const fixedValue = value.toFixed(precision)

  if (padDecimals || precision === 0) {
    return fixedValue
  }

  return Number(fixedValue).toString()
}
