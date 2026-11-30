import { useRef, type ReactNode, type Ref } from 'react'
import {
  primaryButtonStyle,
  surfaceColor
} from '@/components/landing/primitives'
import type { BulkOutputFormat } from '@/lib/bulk/constants'
import type { BulkConversionView } from '@/lib/bulk/conversionState'
import {
  Alert,
  Box,
  Button,
  CloseButton,
  Drawer,
  Flex,
  Portal,
  Stack
} from '@chakra-ui/react'
import {
  LuArrowRightLeft,
  LuDownload,
  LuRotateCcw,
  LuSlidersHorizontal
} from 'react-icons/lu'

import { RailPortalContext } from './railSection'
import { scrollShadows } from './scrollShadows'
import type { BulkWorkbenchResults } from './workbenchModel'

const outputLabels: Record<BulkOutputFormat, string> = {
  csv: 'CSV',
  geojson: 'GeoJSON'
}

interface RailActionsProps {
  canConvert: boolean
  isSubmitting: boolean
  onConvert: () => void
  onDownload: (output: BulkOutputFormat) => void
  // Below lg: opens the settings drawer, from a button beside the actions.
  onOpenSettings?: () => void
  ref?: Ref<HTMLDivElement>
  outputs: BulkOutputFormat[]
  view: BulkConversionView<BulkWorkbenchResults>
}

// The explicit, server-authorized conversion and its downloads: at the rail's
// foot from lg, and at the foot of the page below it, with Settings beside.
export const RailActions = ({
  canConvert,
  isSubmitting,
  onConvert,
  onDownload,
  onOpenSettings,
  outputs,
  ref,
  view
}: RailActionsProps) => {
  const converting = isSubmitting || view.mode === 'converting'
  // Converted, with the settings unchanged since: downloading is all that is
  // left, so Convert file steps aside until a setting changes.
  const complete = view.mode === 'complete'

  return (
    // Sticky at the bottom, so long results below lg never push it out of
    // view; in the rail from lg it sits at the rail's foot anyway.
    <Stack
      ref={ref}
      position='sticky'
      zIndex='docked'
      bottom={0}
      flexShrink={0}
      gap={2.5}
      background={surfaceColor}
      borderTop='1px solid {colors.border}'
      paddingX={2.5}
      paddingY={{ base: 3, lg: 4 }}
    >
      {view.error ? (
        <Alert.Root size='sm' status='error' variant='subtle'>
          <Alert.Indicator />
          <Alert.Content gap={2}>
            <Alert.Title>Conversion failed</Alert.Title>
            <Alert.Description>{view.error}</Alert.Description>
            <Button
              alignSelf='flex-start'
              colorPalette='gray'
              disabled={!canConvert}
              onClick={onConvert}
              size='xs'
              variant='outline'
            >
              <LuRotateCcw />
              Try again
            </Button>
          </Alert.Content>
        </Alert.Root>
      ) : null}
      <Flex gap={2}>
        {onOpenSettings ? (
          <Button onClick={onOpenSettings} variant='outline'>
            <LuSlidersHorizontal />
            Settings
          </Button>
        ) : null}
        {complete ? (
          outputs.map((output) => (
            <Button
              key={output}
              flex={1}
              colorPalette='blue'
              css={primaryButtonStyle}
              disabled={!view.canDownload || !view.results?.downloads[output]}
              onClick={() => onDownload(output)}
            >
              <LuDownload />
              {outputLabels[output]}
            </Button>
          ))
        ) : (
          <Button
            flex={1}
            colorPalette='blue'
            css={primaryButtonStyle}
            disabled={!canConvert || converting}
            loading={converting}
            loadingText='Converting…'
            onClick={onConvert}
          >
            <LuArrowRightLeft />
            Convert file
          </Button>
        )}
      </Flex>
    </Stack>
  )
}

interface SettingsRailProps extends RailActionsProps {
  children: ReactNode
}

// From lg: the conversion settings as a scrolling rail, with the actions at
// its foot. The region is labelled for screen readers instead of a header.
export const SettingsRail = ({ children, ...actions }: SettingsRailProps) => (
  <>
    {/* The scroll container itself is the flex item, so it can shrink to the
        rail's remaining height without any min-size override. */}
    <Box
      flex={1}
      overflowY='auto'
      aria-label='Conversion settings'
      css={scrollShadows('y')}
      role='region'
    >
      {children}
    </Box>
    <RailActions {...actions} />
  </>
)

// Below lg: the same settings in a bottom drawer, opened from the action bar.
// Their select menus open inside the drawer, so they layer above it.
export const SettingsDrawer = ({
  children,
  onOpenChange,
  open
}: {
  children: ReactNode
  onOpenChange: (open: boolean) => void
  open: boolean
}) => {
  const contentRef = useRef<HTMLDivElement>(null)

  return (
    <Drawer.Root
      onOpenChange={(details) => onOpenChange(details.open)}
      open={open}
      placement='bottom'
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content
            ref={contentRef}
            maxHeight='85dvh'
            background={surfaceColor}
            roundedTop='l3'
          >
            <Drawer.Header
              borderBottom='1px solid {colors.border}'
              paddingY={3}
              paddingStart={5}
              paddingEnd={3}
            >
              <Drawer.Title flex={1} fontSize='sm'>
                Conversion settings
              </Drawer.Title>
              <Drawer.CloseTrigger asChild position='static'>
                <CloseButton size='sm' />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Drawer.Body padding={0} css={scrollShadows('y')}>
              <RailPortalContext.Provider value={contentRef}>
                {children}
              </RailPortalContext.Provider>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
