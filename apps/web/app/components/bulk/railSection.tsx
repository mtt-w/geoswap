import { createContext, type ReactNode, type RefObject } from 'react'
import {
  Flex,
  Heading,
  Stack,
  type FlexProps,
  type SegmentGroupRootProps
} from '@chakra-ui/react'

/**
 * Where the settings' select menus open: the document body, or, below lg,
 * the settings drawer, so they layer above it rather than behind.
 */
export const RailPortalContext = createContext<
  RefObject<HTMLElement | null> | undefined
>(undefined)

interface RailSectionProps {
  // Controls on the label's line, such as a count or select all.
  aside?: ReactNode
  children: ReactNode
  label: string
}

// One section of the conversion settings rail: a small mono label, like the
// homepage converter's rail, then the controls. Sections are divided by a
// rule rather than nested in cards.
export const RailSection = ({ aside, children, label }: RailSectionProps) => (
  <Stack
    as='section'
    gap={3}
    borderBottom='1px solid {colors.border}'
    aria-label={label}
    paddingX={2.5}
    paddingY={4}
  >
    <Flex alignItems='center' justifyContent='space-between' gap={2}>
      <Heading
        as='h3'
        color='fg.muted'
        fontFamily='mono'
        fontSize='xs'
        fontWeight='normal'
        letterSpacing='0.06em'
        textTransform='uppercase'
      >
        {label}
      </Heading>
      {aside}
    </Flex>
    {children}
  </Stack>
)

// A tray of rows 4px apart, rounded only at its outer corners, as in the
// homepage converter's conversions rail.
export const RowStack = (props: FlexProps) => (
  <Flex flexDirection='column' gap={1} {...props} />
)

export const rowStyle = {
  alignItems: 'center',
  gap: 2.5,
  minHeight: '9',
  paddingX: 3,
  paddingY: 1.5,
  background: 'bg.muted',
  borderWidth: '1px',
  borderColor: 'border'
} satisfies FlexProps

// Round only the first row's top and the last row's bottom.
export const rowCorners = (index: number, count: number, radius = 'lg') => ({
  borderTopRadius: index === 0 ? radius : 'none',
  borderBottomRadius: index === count - 1 ? radius : 'none'
})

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

// Field labels read like the rail's switch labels.
export const fieldLabelStyle = { fontSize: '13px', fontWeight: 'normal' }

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

// The same, with the choices sharing the rail's width evenly.
export const fullWidthSegmentStyle = {
  ...segmentStyle,
  width: 'full',
  css: {
    ...segmentStyle.css,
    '& [data-part=item]': {
      ...segmentStyle.css['& [data-part=item]'],
      flex: 1,
      justifyContent: 'center'
    }
  }
} satisfies SegmentGroupRootProps
