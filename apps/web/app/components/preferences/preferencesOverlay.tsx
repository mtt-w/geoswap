import { useRef, useState } from 'react'
import { Tooltip } from '@/components/ui'
import { useLocalPreferences } from '@/lib/localPreferences'
import {
  CloseButton,
  Drawer,
  IconButton,
  Portal,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  isDefaultPreferences,
  PreferencesFields,
  ResetPreferencesButton
} from '@geoswap/ui/settings'
import { LuSlidersHorizontal } from 'react-icons/lu'

// Global coordinate preferences drawer, saved in the browser's localStorage.
export const PreferencesOverlay = () => {
  const [open, setOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const { preferences, reset, save } = useLocalPreferences()

  return (
    <Drawer.Root
      onOpenChange={(details) => setOpen(details.open)}
      open={open}
      placement='end'
      size='lg'
    >
      <Tooltip content='Preferences'>
        <IconButton
          borderColor='border'
          aria-expanded={open}
          aria-label='Preferences'
          onClick={() => setOpen(true)}
          rounded='md'
          size='sm'
          variant='outline'
        >
          <LuSlidersHorizontal />
        </IconButton>
      </Tooltip>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content ref={contentRef} background='bg.surface'>
            <Drawer.Header
              alignItems='center'
              gap={3}
              borderBottom='1px solid {colors.border}'
              paddingY={3}
              paddingStart={6}
              paddingEnd={4}
            >
              <Drawer.Title flex={1} fontSize='md'>
                Preferences
              </Drawer.Title>
              <ResetPreferencesButton
                disabled={isDefaultPreferences(preferences)}
                onReset={reset}
                portalRef={contentRef}
              />
              <Drawer.CloseTrigger asChild position='static'>
                <CloseButton size='sm' />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Drawer.Body paddingX={6} paddingY={5}>
              <Stack gap={6}>
                <Text color='fg.muted' fontSize='sm'>
                  How GeoSwap shows your coordinates. Changes save automatically
                  in this browser.
                </Text>
                <PreferencesFields
                  portalRef={contentRef}
                  preferences={preferences}
                  save={save}
                />
              </Stack>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
