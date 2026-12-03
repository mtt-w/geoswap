import type { ReactNode } from 'react'
import { Badge, Span } from '@chakra-ui/react'

export { ClipboardCard } from '@geoswap/ui'
export {
  AxisChip,
  FmtTag,
  goldColor,
  pageColor,
  primaryButtonStyle,
  proHighlightStyle,
  surfaceColor
} from '@geoswap/ui/converter'

// Shared surface pairs for the landing page. The design uses one flat
// background with raised cards; these map its tokens onto the theme scales.
export const raisedColor = { base: 'bg/30', _dark: 'gray.800/30' }
export const nestedColor = { base: 'gray.50', _dark: 'gray.900' }
export const sunkenColor = { base: 'gray.100', _dark: 'gray.950' }
export const lineStrongColor = { base: 'gray.300', _dark: 'gray.700' }

// The Ocean brand gradient applied to emphasized headline words and stats.
export const GradientText = ({ children }: { children: ReactNode }) => (
  <Span
    color='transparent'
    bgGradient='to-r'
    backgroundClip='text'
    gradientFrom='blue.600'
    gradientTo='blue.400'
    gradientVia='blue.500'
  >
    {children}
  </Span>
)

// Section tag chip ("Capabilities", "Pricing", …).
export const SectionTag = ({ children }: { children: ReactNode }) => (
  <Badge
    color='fg.muted'
    fontFamily='mono'
    fontWeight='bold'
    letterSpacing='0.04em'
    textTransform='uppercase'
    colorPalette='gray'
    rounded='sm'
    size='sm'
    variant='outline'
  >
    {children}
  </Badge>
)
