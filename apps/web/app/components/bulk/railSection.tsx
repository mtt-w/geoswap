import { createContext, type ReactNode, type RefObject } from 'react'
import {
  Flex,
  Heading,
  Stack,
  type FlexProps,
  type SegmentGroupRootProps
} from '@chakra-ui/react'
import { segmentStyle } from '@geoswap/ui/settings'

export {
  segmentStyle,
  trackColor,
  trackRowStyle,
  TrackStack
} from '@geoswap/ui/settings'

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

// Field labels read like the rail's switch labels.
export const fieldLabelStyle = { fontSize: '13px', fontWeight: 'normal' }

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
