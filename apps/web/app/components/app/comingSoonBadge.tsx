import { Badge, type BadgeProps } from '@chakra-ui/react'

// Marks features that aren't built yet. Neutral gray so an availability state
// never reads like a blue format or axis tag.
export const ComingSoonBadge = (props: BadgeProps) => (
  <Badge
    color='fg.muted'
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
    colorPalette='gray'
    size='sm'
    variant='outline'
    {...props}
  >
    Coming soon
  </Badge>
)
