import { useMemo } from 'react'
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
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue,
  storeUseTokenParser
} from '@/utils/storage'
import { Button, Code, HStack, Table, Text } from '@chakra-ui/react'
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
  const openTab = () => {
    browser.tabs.create({
      active: true,
      url: browser.runtime.getURL('/popup.html')
    })
  }

  const submittedValueState = useStorage(storeSubmittedValue)
  const submittedState = useStorage(storeSubmitted)
  const selectedFormatState = useStorage(storeSelectedFormat)
  const formatFallbackState = useStorage(storeFormatFallback)
  const tokenParserState = useStorage(storeUseTokenParser)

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
        key: storeUseTokenParser.key,
        value: tokenParserState.value,
        isLoading: tokenParserState.isLoading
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
      tokenParserState.value,
      tokenParserState.isLoading
    ]
  )

  if (!debug) return null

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
            <HStack mb={4} justify='space-between'>
              <Text fontSize='sm'>Tokenized parser</Text>
              <Button
                size='xs'
                variant='outline'
                onClick={() =>
                  tokenParserState.setValue(!Boolean(tokenParserState.value))
                }
              >
                {Boolean(tokenParserState.value) ? 'Enabled' : 'Disabled'}
              </Button>
            </HStack>
            <Table.Root size='sm'>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Key</Table.ColumnHeader>
                  <Table.ColumnHeader>Value</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {storageRows.map((item) => (
                  <Table.Row key={item.key}>
                    <Table.Cell>{item.key}</Table.Cell>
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
        </DrawerContent>
      </DrawerRoot>
    </>
  )
}

export { DebugDrawer }
