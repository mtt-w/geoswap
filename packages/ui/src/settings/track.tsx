import { Flex, type FlexProps } from '@chakra-ui/react'

// One row on the soft track. An on row is raised, like a segmented control's
// choice; an off row sits flat on the track. Both tint on hover.
export const trackRowStyle = (raised: boolean) =>
  ({
    alignItems: 'center',
    gap: 2.5,
    minHeight: '9',
    paddingX: 2.5,
    paddingY: 1.5,
    ...(raised
      ? {
          background: { base: 'white', _dark: 'gray.800' },
          boxShadow: { base: 'xs', _dark: 'none' },
          _hover: { background: { base: 'gray.50', _dark: 'gray.700/80' } }
        }
      : {
          _hover: { background: { base: 'white/60', _dark: 'gray.900/70' } }
        })
  }) satisfies FlexProps

// Rows on the soft track, like a segmented control: an on row is raised, an
// off one sits flat on the track. Rows round only at the group's corners.
export const TrackStack = (props: FlexProps) => (
  <Flex
    flexDirection='column'
    gap={1}
    padding={1}
    background='bg.sunken'
    rounded='lg'
    {...props}
  />
)
