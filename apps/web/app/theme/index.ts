import { createGeoswapSystem } from '@geoswap/ui'

export const system = createGeoswapSystem({
  globalCss: {
    html: {
      backgroundColor: 'bg.muted'
    },
    body: {
      minHeight: '100svh',
      backgroundColor: 'bg.muted',
      fontSize: '100% !important',
      fontFamily: 'unset !important'
    }
  }
})
