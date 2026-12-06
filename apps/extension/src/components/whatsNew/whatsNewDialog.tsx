import { useRef } from 'react'
import { CloseButton } from '@/components/ui'
import { useWhatsNew } from '@/hooks/useWhatsNew'
import { changelogUrl } from '@/utils/releaseUpdates'
import {
  Button,
  Dialog,
  Flex,
  Heading,
  List,
  Portal,
  Stack,
  Text,
  type TextProps
} from '@chakra-ui/react'
import {
  releaseChangeKinds,
  releaseChangeLabels
} from '@geoswap/core/releaseNotes'
import { FmtTag } from '@geoswap/ui/converter'
import { LuArrowUpRight } from 'react-icons/lu'

// Mono uppercase label, as on the web app's changelog.
const Label = (props: TextProps) => (
  <Text
    color='fg.subtle'
    fontFamily='mono'
    fontSize='11px'
    fontWeight='medium'
    letterSpacing='0.14em'
    textTransform='uppercase'
    {...props}
  />
)

// After a major or minor update, the release notes since the version the
// user last saw, once. Closing it in any way marks them seen.
export const WhatsNewDialog = () => {
  const { currentVersion, notes, dismiss } = useWhatsNew()
  const gotItRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog.Root
      // Focus the main action, not the link to the changelog.
      initialFocusEl={() => gotItRef.current}
      onOpenChange={(details) => {
        if (!details.open) dismiss()
      }}
      open={notes.length > 0}
      placement='center'
      scrollBehavior='inside'
      size='md'
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header flexDirection='column' gap={1}>
              <Label>What’s new</Label>
              <Dialog.Title fontSize='lg' letterSpacing='-0.02em'>
                GeoSwap {currentVersion}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap={6}>
                {notes.map((note) => (
                  <Stack key={note.version} as='section' gap={3}>
                    <Stack gap={1}>
                      <Flex alignItems='center' gap={2}>
                        <FmtTag>{note.version}</FmtTag>
                        <Heading as='h3' fontSize='sm' fontWeight='semibold'>
                          {note.title}
                        </Heading>
                      </Flex>
                      <Text color='fg.muted' fontSize='sm'>
                        {note.summary}
                      </Text>
                    </Stack>
                    {releaseChangeKinds.map((kind) => {
                      const changes = note.changes[kind]
                      if (!changes?.length) return null

                      return (
                        <Stack key={kind} gap={1.5}>
                          <Label>{releaseChangeLabels[kind]}</Label>
                          <List.Root
                            gap={1}
                            color='fg.muted'
                            fontSize='sm'
                            paddingStart={4}
                          >
                            {changes.map((change) => (
                              <List.Item
                                key={change}
                                _marker={{ color: 'blue.fg' }}
                              >
                                {change}
                              </List.Item>
                            ))}
                          </List.Root>
                        </Stack>
                      )
                    })}
                  </Stack>
                ))}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button asChild size='sm' variant='outline'>
                <a href={changelogUrl} rel='noreferrer' target='_blank'>
                  Full changelog
                  <LuArrowUpRight />
                </a>
              </Button>
              <Dialog.ActionTrigger asChild>
                <Button
                  ref={gotItRef}
                  layerStyle='raised'
                  colorPalette='blue'
                  size='sm'
                >
                  Got it
                </Button>
              </Dialog.ActionTrigger>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size='sm' />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
