import { Badge, type BadgeProps } from '@chakra-ui/react'

// Marks features that aren't built yet; matches PlanBadge and FmtTag.
export const ComingSoonBadge = (props: BadgeProps) => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
    colorPalette='blue'
    size='sm'
    variant='subtle'
    {...props}
  >
    Coming soon
  </Badge>
)
