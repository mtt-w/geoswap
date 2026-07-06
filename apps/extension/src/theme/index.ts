import { createGeoswapSystem } from '@geoswap/ui'

export const system = createGeoswapSystem({
  globalCss: {
    html: {
      backgroundColor: 'bg.muted'
    },
    body: {
      minWidth: 750,
      minHeight: 600,
      backgroundColor: 'bg.muted',
      fontSize: '100% !important',
      fontFamily: 'unset !important'
    },
    '#root': {
      minHeight: '100svh'
    }
  }
})
