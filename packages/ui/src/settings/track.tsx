import {
  Flex,
  type FlexProps,
  type SegmentGroupRootProps
} from '@chakra-ui/react'

// The soft track behind segmented controls, the pair toggles, and the results
// table's stripes.
export const trackColor = { base: 'gray.100', _dark: 'gray.950' }

// One row on the track. An on row is raised, like a segmented control's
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
    background={trackColor}
    rounded='lg'
    {...props}
  />
)

// Segmented controls as a soft track with the choice raised on it: no
// dividers, muted labels, and the selected label in full colour.
export const segmentStyle = {
  boxShadow: 'none',
  padding: 1,
  background: trackColor,
  css: {
    '--segment-radius': 'radii.md',
    '--segment-indicator-bg': 'colors.white',
    '--segment-indicator-shadow': 'shadows.xs',
    _dark: {
      '--segment-indicator-bg': 'colors.gray.800',
      '--segment-indicator-shadow': 'none'
    },
    '& [data-part=item]': { color: 'fg.muted', fontWeight: 'medium' },
    '& [data-part=item][data-state=checked]': { color: 'fg' },
    '& [data-part=item]::before': { display: 'none' }
  }
} satisfies SegmentGroupRootProps
