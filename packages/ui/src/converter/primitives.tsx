import { Badge, type BadgeProps } from '@chakra-ui/react'
import type { AxisOrder } from '@geoswap/core'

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
