import { Badge, type BadgeProps } from '@chakra-ui/react'

// Marks a Pro feature, in the landing page's gold.
export const ProBadge = (props: BadgeProps) => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    colorPalette='yellow'
    size='xs'
    variant='subtle'
    {...props}
  >
    Pro
  </Badge>
)
