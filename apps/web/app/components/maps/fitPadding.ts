// Room a fit always keeps, in pixels, whatever the padding.
const minFitRoom = 40

// Scales padding down, keeping its proportions, so it never fills the map.
// Mid-resize (say, phone to desktop) the map can briefly be smaller than
// the padding its new layout wants; MapLibre's globe then throws reading the
// camera it could not fit, rather than skipping the fit.
export const paddingWithinMap = (
  padding: { top: number; right: number; bottom: number; left: number },
  width: number,
  height: number
) => {
  const scale = (start: number, end: number, size: number) =>
    Math.min(1, Math.max(0, size - minFitRoom) / Math.max(1, start + end))
  const x = scale(padding.left, padding.right, width)
  const y = scale(padding.top, padding.bottom, height)

  return {
    top: Math.floor(padding.top * y),
    right: Math.floor(padding.right * x),
    bottom: Math.floor(padding.bottom * y),
    left: Math.floor(padding.left * x)
  }
}
