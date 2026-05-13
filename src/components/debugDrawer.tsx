import { useMemo, useState } from 'react'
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
import { normalizeUserSettings } from '@/utils/settings'
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue,
  storeUserSettings
} from '@/utils/storage'
import { Button, Code, DrawerFooter, Table, Text } from '@chakra-ui/react'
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

const DebugDrawer = () => {
  const debug = Boolean(
    import.meta.env.DEV && import.meta.env.WXT_DEBUG_STORAGE
  )
  const [isClearingStorage, setIsClearingStorage] = useState(false)

  const openTab = () => {
    browser.tabs.create({
      active: true,
      url: browser.runtime.getURL('/popup.html')
    })
  }

  const clearStorage = async () => {
    setIsClearingStorage(true)

    try {
      await clearStoredCoordinates()
    } finally {
      setIsClearingStorage(false)
    }
  }

  const submittedValueState = useStorage(storeSubmittedValue)
  const submittedState = useStorage(storeSubmitted)
  const selectedFormatState = useStorage(storeSelectedFormat)
  const formatFallbackState = useStorage(storeFormatFallback)
  const userSettingsState = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(userSettingsState.value)

  const storageRows = useMemo(
    () => [
      {
        key: storeSubmittedValue.key,
        value: submittedValueState.value,
        isLoading: submittedValueState.isLoading
      },
      {
        key: storeSubmitted.key,
        value: submittedState.value,
        isLoading: submittedState.isLoading
      },
      {
        key: storeSelectedFormat.key,
        value: selectedFormatState.value,
        isLoading: selectedFormatState.isLoading
      },
      {
        key: storeFormatFallback.key,
        value: formatFallbackState.value,
        isLoading: formatFallbackState.isLoading
      },
      {
        key: storeUserSettings.key,
        value: userSettingsState.value,
        isLoading: userSettingsState.isLoading
      }
    ],
    [
      submittedValueState.value,
      submittedValueState.isLoading,
      submittedState.value,
      submittedState.isLoading,
      selectedFormatState.value,
      selectedFormatState.isLoading,
      formatFallbackState.value,
      formatFallbackState.isLoading,
      userSettingsState.value,
      userSettingsState.isLoading
    ]
  )

  if (!debug || !settings.showDebugTools) return null

  return (
    <>
      <Button
        variant='surface'
        size='sm'
        position='fixed'
        zIndex={10}
        bottom={3}
        right={40}
        onClick={openTab}
      >
        Open in tab
      </Button>
      <DrawerRoot size='md'>
        <DrawerBackdrop />
        <DrawerTrigger asChild>
          <Button
            variant='solid'
            size='sm'
            position='fixed'
            zIndex={10}
            bottom={3}
            right={3}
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
            <Table.Root size='sm' variant='outline'>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Key</Table.ColumnHeader>
                  <Table.ColumnHeader>Value</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {storageRows.map((item) => (
                  <Table.Row key={item.key}>
                    <Table.Cell verticalAlign={'top'}>{item.key}</Table.Cell>
                    <Table.Cell>
                      {item.isLoading ? (
                        <Text color='fg.muted'>Loading...</Text>
                      ) : (
                        <Code whiteSpace='pre-wrap' display='block'>
                          {formatStorageValue(item.value)}
                        </Code>
                      )}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </DrawerBody>
          <DrawerFooter>
            <Button
              size='xs'
              variant='subtle'
              colorPalette='red'
              marginLeft='auto'
              disabled={isClearingStorage}
              onClick={clearStorage}
            >
              {isClearingStorage ? 'Clearing...' : 'Clear coordinates'}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </DrawerRoot>
    </>
  )
}

export { DebugDrawer }
