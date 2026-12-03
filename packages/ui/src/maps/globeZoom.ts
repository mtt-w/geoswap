// MapLibre's globe is about 163px across at zoom 0 and doubles with each
// zoom level.
const globeWidthAtZoom0 = 163

/**
 * The zoom at which the globe spans `fill` times the map's height: above 1
 * it overfills the map, so the globe reads as close up on any screen.
 */
export const globeFillZoom = (height: number, fill = 1.15) =>
  Math.log2((height * fill) / globeWidthAtZoom0)
