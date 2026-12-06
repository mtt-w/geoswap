import {
  createSystem,
  defaultConfig,
  defineLayerStyles,
  defineSlotRecipe,
  type SystemConfig
} from '@chakra-ui/react'

const selectSlotRecipe = defineSlotRecipe({
  slots: ['trigger', 'content', 'item'],
  variants: {
    size: {
      '2xs': {
        trigger: {
          h: '6',
          minW: '6',
          px: '2',
          fontSize: 'sm',
          fontWeight: 'medium'
        }
      }
    }
  }
})

// Segmented controls as a soft track with the choice raised on it: no
// dividers, muted labels, and the selected label in full colour.
const segmentGroupSlotRecipe = defineSlotRecipe({
  slots: ['root', 'item', 'indicator'],
  base: {
    root: {
      '--segment-radius': 'radii.md',
      '--segment-indicator-bg': {
        _light: 'colors.white',
        _dark: 'colors.gray.800'
      },
      '--segment-indicator-shadow': { _light: 'shadows.xs', _dark: 'none' },
      boxShadow: 'none',
      padding: '1',
      background: 'bg.sunken'
    },
    item: {
      color: 'fg.muted',
      fontWeight: 'medium',
      _checked: { color: 'fg' },
      _before: { display: 'none' }
    }
  }
})

// Alerts as flat panels like the rest of the app: a faint wash of the status
// colour behind the text and a hairline edge in the same colour, instead of
// Chakra's solid tinted block. The colour stays on the icon; the text keeps
// the page's own colours. Success uses the brand lime, not Chakra's green.
const alertSlotRecipe = defineSlotRecipe({
  slots: ['root', 'title', 'description', 'indicator', 'content'],
  variants: {
    status: {
      success: { root: { colorPalette: 'lime' } }
    },
    variant: {
      subtle: {
        root: {
          bg: 'colorPalette.solid/6',
          borderWidth: '1px',
          borderColor: 'colorPalette.solid/25',
          borderRadius: 'lg',
          color: 'fg'
        },
        indicator: { color: 'colorPalette.fg' },
        // Muted under a title; a message on its own reads as the title.
        description: { color: 'fg.muted', '&:only-child': { color: 'fg' } }
      }
    }
  }
})

const sharedConfig = {
  theme: {
    tokens: {
      colors: {
        gray: {
          50: { value: '#f8fafc' },
          100: { value: '#f1f5f9' },
          200: { value: '#e2e8f0' },
          300: { value: '#cbd5e1' },
          400: { value: '#94a3b8' },
          500: { value: '#64748b' },
          600: { value: '#475569' },
          700: { value: '#334155' },
          800: { value: '#1e293b' },
          900: { value: '#0f172a' },
          950: { value: '#020617' }
        },
        blue: {
          50: { value: '#f0f9ff' },
          100: { value: '#e0f2fe' },
          200: { value: '#bae6fd' },
          300: { value: '#7dd3fc' },
          400: { value: '#38bdf8' },
          500: { value: '#0ea5e9' },
          600: { value: '#0284c7' },
          700: { value: '#0369a1' },
          800: { value: '#075985' },
          900: { value: '#0c4a6e' },
          950: { value: '#082f49' }
        },
        lime: {
          50: { value: '#f7fee7' },
          100: { value: '#ecfccb' },
          200: { value: '#d9f99d' },
          300: { value: '#bef264' },
          400: { value: '#a3e635' },
          500: { value: '#84cc16' },
          600: { value: '#65a30d' },
          700: { value: '#4d7c0f' },
          800: { value: '#3f6212' },
          900: { value: '#365314' },
          950: { value: '#1a2e05' }
        }
      }
    },
    semanticTokens: {
      colors: {
        bg: {
          // The page behind the content. Chakra's dark `bg` is a neutral
          // black, which clashes with the slate panels and the navy basemap,
          // so dark mode uses the darkest slate instead.
          page: {
            value: { _light: '{colors.bg}', _dark: '{colors.gray.950}' }
          },
          // Panels and cards raised on the page or the chrome.
          surface: {
            value: { _light: '{colors.white}', _dark: '{colors.gray.900}' }
          },
          // Recessed areas: the app chrome around the inset panel, the soft
          // track behind segmented controls, and empty map wells.
          sunken: {
            value: { _light: '{colors.gray.100}', _dark: '{colors.gray.950}' }
          },
          // A quiet hover for controls drawn straight onto a sunken area.
          sunkenHover: {
            value: {
              _light: '{colors.gray.200/70}',
              _dark: '{colors.gray.900/80}'
            }
          }
        },
        // The Pro accent: always gold, independent of the blue brand palette.
        gold: {
          value: { _light: '{colors.yellow.600}', _dark: '{colors.yellow.400}' }
        },
        lime: {
          contrast: {
            value: { _light: 'white', _dark: 'white' }
          },
          fg: {
            value: { _light: '{colors.lime.700}', _dark: '{colors.lime.300}' }
          },
          muted: {
            value: { _light: '{colors.lime.50}', _dark: '{colors.lime.950}' }
          },
          subtle: {
            value: { _light: '{colors.lime.100}', _dark: '{colors.lime.900}' }
          },
          emphasized: {
            value: { _light: '{colors.lime.200}', _dark: '{colors.lime.800}' }
          },
          solid: {
            value: { _light: '{colors.lime.600}', _dark: '{colors.lime.600}' }
          }
        }
      }
    },
    layerStyles: defineLayerStyles({
      // Solid buttons: a hairline edge a step darker than the fill and a
      // soft top highlight, so they read as raised rather than flat.
      raised: {
        value: {
          borderWidth: '1px',
          borderColor: 'colorPalette.700',
          boxShadow: 'inset 0 1px 0 {colors.white/25}'
        }
      }
    }),
    slotRecipes: {
      alert: alertSlotRecipe,
      select: selectSlotRecipe,
      segmentGroup: segmentGroupSlotRecipe
    }
  }
} satisfies SystemConfig

export const createGeoswapSystem = (config: SystemConfig = {}) =>
  createSystem(defaultConfig, sharedConfig, config)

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
