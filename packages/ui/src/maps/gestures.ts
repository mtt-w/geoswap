import type { SystemStyleObject } from '@chakra-ui/react'

/**
 * MapLibre's "use two fingers" / "Ctrl + scroll" overlay, restyled to match
 * the app's cards. Apply to the map's container, which should isolate its
 * stacking so the overlay's z-index stays inside the map.
 */
export const cooperativeGestureStyles = {
  '& .maplibregl-cooperative-gesture-screen': {
    background: 'bg/60',
    backdropFilter: 'blur(2px)',
    fontFamily: 'body',
    fontSize: 'sm'
  },
  '& .maplibregl-desktop-message, & .maplibregl-mobile-message': {
    color: 'fg',
    fontWeight: 'medium',
    background: 'bg.panel',
    borderWidth: '1px',
    borderColor: 'border.emphasized',
    rounded: 'lg',
    boxShadow: 'md',
    paddingX: 3.5,
    paddingY: 2
  }
} satisfies SystemStyleObject
