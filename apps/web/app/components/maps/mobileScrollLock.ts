import { lgQuery, useMatchMedia } from '@/components/ui'

export { cooperativeGestureStyles } from '@geoswap/ui/maps'

/**
 * Whether a signed-in page's map should lock scrolling: below lg, where the
 * page scrolls past the map, it takes two fingers to pan (Ctrl + scroll to
 * zoom), so a swipe scrolls the page; from lg a plain scroll zooms. Client
 * only, as the map is, and read when the map mounts.
 */
export const useMobileScrollLock = () => !useMatchMedia(lgQuery)
