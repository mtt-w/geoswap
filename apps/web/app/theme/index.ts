import { createGeoswapSystem } from '@geoswap/ui'

export const system = createGeoswapSystem({
  globalCss: {
    html: {
      backgroundColor: 'bg.muted',
      // Inherited, so every scroll area gets the same slim, theme-coloured bar.
      scrollbarWidth: 'thin',
      scrollbarColor: '{colors.border.emphasized} transparent'
    },
    body: {
      minHeight: '100svh',
      backgroundColor: 'bg.muted',
      fontSize: '100% !important',
      fontFamily: 'unset !important'
    }
  }
})
