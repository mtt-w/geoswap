import {
  Badge,
  type BadgeProps,
  type SystemStyleObject
} from '@chakra-ui/react'
import type { AxisOrder } from '@geoswap/core'

// Shared surface pairs. The design uses one flat background with raised
// cards; these map its tokens onto the theme scales.
export const surfaceColor = { base: 'white', _dark: 'gray.900' }

// Gold is the fixed Pro accent — independent of the blue brand palette.
export const goldColor = { base: 'yellow.600', _dark: 'yellow.400' }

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
export const AxisChip = ({ kind = 'xy' }: { kind?: AxisOrder }) => (
  <FmtTag colorPalette={kind === 'yx' ? 'lime' : 'blue'}>
    {kind === 'yx' ? 'Y X' : 'X Y'}
  </FmtTag>
)

// Pro is always gold — frosted glass over a gold tint, independent of the
// brand blue. Spread onto a card that already has a 1px border.
export const proHighlightStyle = {
  borderWidth: '1.5px',
  borderColor: {
    base: 'yellow.600/55',
    _dark: 'yellow.400/55'
  },
  background: 'transparent',
  backgroundImage: {
    base: 'linear-gradient(0deg, {colors.yellow.600/13} 0%, {colors.white/40} 100%)',
    _dark:
      'linear-gradient(0deg, {colors.yellow.400/13} 0%, {colors.gray.800/26} 100%)'
  },
  backdropFilter: 'blur(16px) saturate(1.4)',
  boxShadow: {
    base: '0 24px 60px -28px {colors.yellow.600}, inset 0 1px 0 {colors.white/22}',
    _dark:
      '0 24px 60px -28px {colors.yellow.400}, inset 0 1px 0 {colors.white/22}'
  }
} satisfies SystemStyleObject

// Primary (solid blue) buttons: a hairline edge a step darker than the fill
// and a soft top highlight, so they read as raised rather than flat.
export const primaryButtonStyle = {
  borderWidth: '1px',
  borderColor: 'blue.700',
  boxShadow: 'inset 0 1px 0 {colors.white/25}'
} satisfies SystemStyleObject

// The converter's canvas. Chakra's dark `bg` is a neutral black, which
// clashes with the slate panels and the navy basemap, so dark mode uses the
// darkest slate instead.
export const pageColor = { base: 'bg', _dark: 'gray.950' }
