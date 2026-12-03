import { createGeoswapSystem } from '@geoswap/ui'

export const system = createGeoswapSystem({
  globalCss: {
    html: {
      backgroundColor: 'bg.muted'
    },
    // Slim, theme-coloured scrollbars. Chromium's standard scrollbar keeps
    // its arrow buttons, so it is styled through the -webkit- pseudo
    // elements instead, which it ignores wherever the standard properties
    // are set. The track stops short of the panel's rounded corners, so they
    // never clip the bar.
    '*::-webkit-scrollbar': {
      width: '10px',
      height: '10px'
    },
    '*::-webkit-scrollbar-button': {
      display: 'none'
    },
    '*::-webkit-scrollbar-track': {
      background: 'transparent',
      // Where the inset thumb runs, the panel's 12px corners only cut 4px
      // deep, so that's all the track needs to stop short by.
      marginBlock: '{spacing.1}'
    },
    '*::-webkit-scrollbar-thumb': {
      background: '{colors.border.emphasized}',
      backgroundClip: 'padding-box',
      border: '3px solid transparent',
      borderRadius: '{radii.full}'
    },
    '*::-webkit-scrollbar-thumb:hover': {
      background: '{colors.fg.subtle}',
      backgroundClip: 'padding-box'
    },
    '*::-webkit-scrollbar-corner': {
      background: 'transparent'
    },
    // Firefox has no arrow buttons; the standard properties do it there.
    '*': {
      '@supports not selector(::-webkit-scrollbar)': {
        scrollbarWidth: 'thin',
        scrollbarColor: '{colors.border.emphasized} transparent'
      }
    },
    body: {
      minWidth: 800,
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
