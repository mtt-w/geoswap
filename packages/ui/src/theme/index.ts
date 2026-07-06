import {
  createSystem,
  defaultConfig,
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
    slotRecipes: {
      select: selectSlotRecipe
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
