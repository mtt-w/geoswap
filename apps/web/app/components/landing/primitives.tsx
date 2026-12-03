import type { ReactNode } from 'react'
import { Badge, Span } from '@chakra-ui/react'

export { ClipboardCard } from '@geoswap/ui'
export { AxisChip, FmtTag } from '@geoswap/ui/converter'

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
