import { useCallback, useSyncExternalStore } from 'react'

/** Chakra's lg breakpoint (1024px), where the app shell's layout changes. */
export const lgQuery = '(min-width: 1024px)'

/**
 * Whether a media query matches, kept current. The server render (and the
 * hydrating render) take `serverValue`, so use it for behaviour and for
 * client-only content, not for anything painted on the server.
 */
export const useMatchMedia = (query: string, serverValue = false) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query]
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue
  )
}
