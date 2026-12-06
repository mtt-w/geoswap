import { useEffect, useState } from 'react'
import {
  DrawerBackdrop,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer'
import { useStorage } from '@/hooks/useStorage'
import { clearStoredCoordinates } from '@/utils/clearStorage'
import {
  clearDebugStorage,
  debugStorageAreas,
  readDebugStorage,
  removeDebugStorageEntry,
  type DebugStorageEntry
} from '@/utils/debugStorage'
import { replayableVersions } from '@/utils/releaseUpdates'
import { normalizeUserSettings } from '@/utils/settings'
import { storeLastSeenVersion, storeUserSettings } from '@/utils/storage'
import {
  Badge,
  Button,
  Code,
  DrawerFooter,
  HStack,
  Stack,
  Table,
  Text
} from '@chakra-ui/react'
import { browser } from 'wxt/browser'

const formatStorageValue = (value: unknown): string => {
  if (value === undefined) return 'undefined'
  if (value === null) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)

  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

// Every stored key, reread whenever browser storage changes.
const useDebugStorage = () => {
  const [entries, setEntries] = useState<DebugStorageEntry[] | null>(null)

  useEffect(() => {
    const load = () => void readDebugStorage().then(setEntries)

    load()
    browser.storage.onChanged.addListener(load)
    return () => browser.storage.onChanged.removeListener(load)
  }, [])

  return entries
}

const DebugDrawer = () => {
  const debug = import.meta.env.DEV
  // The key being removed, or the name of the action running.
  const [pending, setPending] = useState<string | null>(null)
  const entries = useDebugStorage()
  const userSettingsState = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(userSettingsState.value)
  const currentVersion = browser.runtime.getManifest().version
  const replayVersions = replayableVersions(currentVersion)

  const openTab = () => {
    browser.tabs.create({
      active: true,
      url: browser.runtime.getURL('/popup.html')
    })
  }

  const run = async (name: string, action: () => Promise<void>) => {
    setPending(name)

    try {
      await action()
    } finally {
      setPending(null)
    }
  }

  if (!debug || !settings.showDebugTools) return null

  return (
    <>
      <Button
        position='fixed'
        zIndex={10}
        right={40}
        bottom={3}
        onClick={openTab}
        size='sm'
        variant='surface'
      >
        Open in tab
      </Button>
      <DrawerRoot size='md'>
        <DrawerBackdrop />
        <DrawerTrigger asChild>
          <Button
            position='fixed'
            zIndex={10}
            right={3}
            bottom={3}
            size='sm'
            variant='solid'
          >
            Open Debugger
          </Button>
        </DrawerTrigger>
        <DrawerContent offset='2' rounded='md'>
          <DrawerCloseTrigger />
          <DrawerHeader>
            <DrawerTitle>Storage Keys</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <Stack gap='2' marginBottom='4'>
              <Text fontWeight='medium'>What’s new</Text>
              <Text textStyle='sm' color='fg.muted'>
                {replayVersions.length > 0
                  ? `Set the last seen version to show the notes since it. Installed: ${currentVersion}.`
                  : `No earlier feature release than ${currentVersion} to show notes from.`}
              </Text>
              {replayVersions.length > 0 && (
                <HStack flexWrap='wrap'>
                  {replayVersions.map((version) => (
                    <Button
                      key={version}
                      disabled={pending !== null}
                      onClick={() =>
                        run(`whatsNew:${version}`, () =>
                          storeLastSeenVersion.setValue(version)
                        )
                      }
                      size='xs'
                      variant='outline'
                    >
                      Seen {version}
                    </Button>
                  ))}
                </HStack>
              )}
            </Stack>
            {entries === null ? (
              <Text color='fg.muted'>Loading...</Text>
            ) : entries.length === 0 ? (
              <Text color='fg.muted'>Nothing in storage.</Text>
            ) : (
              debugStorageAreas.map((area) => {
                const areaEntries = entries.filter(
                  (entry) => entry.area === area
                )
                if (areaEntries.length === 0) return null

                return (
                  <Table.Root
                    key={area}
                    marginBottom='4'
                    size='sm'
                    variant='outline'
                  >
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeader width='35%'>
                          {area}
                        </Table.ColumnHeader>
                        <Table.ColumnHeader>Value</Table.ColumnHeader>
                        <Table.ColumnHeader width='1%' />
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {areaEntries.map((entry) => (
                        <Table.Row key={entry.key}>
                          <Table.Cell verticalAlign='top'>
                            <Text>{entry.name}</Text>
                            {entry.version !== undefined && (
                              <Badge marginTop='1' size='sm' variant='outline'>
                                v{entry.version}
                              </Badge>
                            )}
                          </Table.Cell>
                          <Table.Cell verticalAlign='top'>
                            <Code display='block' whiteSpace='pre-wrap'>
                              {formatStorageValue(entry.value)}
                            </Code>
                          </Table.Cell>
                          <Table.Cell verticalAlign='top'>
                            <Button
                              colorPalette='red'
                              disabled={pending !== null}
                              onClick={() =>
                                run(entry.key, () =>
                                  removeDebugStorageEntry(entry.key)
                                )
                              }
                              size='xs'
                              variant='ghost'
                            >
                              {pending === entry.key ? 'Removing...' : 'Remove'}
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                )
              })
            )}
          </DrawerBody>
          <DrawerFooter>
            <HStack marginLeft='auto'>
              <Button
                colorPalette='red'
                disabled={pending !== null}
                onClick={() => run('coordinates', clearStoredCoordinates)}
                size='xs'
                variant='subtle'
              >
                {pending === 'coordinates'
                  ? 'Clearing...'
                  : 'Clear coordinates'}
              </Button>
              <Button
                colorPalette='red'
                disabled={pending !== null || entries?.length === 0}
                onClick={() => run('everything', clearDebugStorage)}
                size='xs'
                variant='solid'
              >
                {pending === 'everything' ? 'Clearing...' : 'Clear everything'}
              </Button>
            </HStack>
          </DrawerFooter>
        </DrawerContent>
      </DrawerRoot>
    </>
  )
}

export { DebugDrawer }
