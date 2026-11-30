import { surfaceColor } from '@/components/landing/primitives'

// The signed-in app's two surfaces, from existing theme tokens. The chrome is
// the background the sidebar and top bar sit on; each page lives on a panel
// inset into it.
export const chromeColor = { base: 'gray.100', _dark: 'gray.950' }
export const panelColor = surfaceColor

// A quiet hover for controls drawn straight onto the chrome.
export const chromeHoverColor = { base: 'gray.200/70', _dark: 'gray.900/80' }
