import type { ReactNode } from 'react'
import {
  Badge,
  Flex,
  Span,
  type BadgeProps,
  type FlexProps
} from '@chakra-ui/react'

export { ClipboardCard } from '@geoswap/ui'

// Shared surface pairs for the landing page. The design uses one flat
// background with raised cards; these map its tokens onto the theme scales.
export const surfaceColor = { base: 'white', _dark: 'gray.900' }
export const raisedColor = { base: 'bg', _dark: 'gray.800' }
export const nestedColor = { base: 'gray.50', _dark: 'gray.900' }
export const sunkenColor = { base: 'gray.100', _dark: 'gray.950' }
export const lineStrongColor = { base: 'gray.300', _dark: 'gray.700' }

// Gold is the fixed Pro accent — independent of the blue brand palette.
export const goldColor = { base: 'yellow.600', _dark: 'yellow.400' }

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

// Format abbreviation tag (mono pill, e.g. "DD", "MGRS").
export const FmtTag = ({
  colorPalette = 'blue',
  ...rest
}: BadgeProps & { colorPalette?: 'blue' | 'lime' | 'gray' }) => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    colorPalette={colorPalette}
    size='xs'
    variant='subtle'
    {...rest}
  />
)

// Axis chip — the "X Y" (blue) / "Y X" (lime) ordering badges.
export const AxisChip = ({ kind = 'xy' }: { kind?: 'xy' | 'yx' }) => (
  <FmtTag colorPalette={kind === 'yx' ? 'lime' : 'blue'}>
    {kind === 'yx' ? 'Y X' : 'X Y'}
  </FmtTag>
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

// Card stack container, styled like the extension's results groups.
export const ValueGroup = (props: FlexProps) => (
  <Flex flexDirection='column' gap={1} {...props} />
)
