import { Button } from '@/components/ui/button'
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
import { Code, Table } from '@chakra-ui/react'
import { browser } from 'wxt/browser'

const DebugDrawer = () => {
  const debug = import.meta.env.DEV && import.meta.env.WXT_DEBUG_STORAGE
  const isPopup = browser.extension.getViews({ type: 'popup' }).length > 0
  const openTab = () => {
    browser.tabs.create({
      active: true,
      url: browser.runtime.getURL('/popup.html')
    })
  }
  // const [submitted, _su, { isLoading: suLoading }] = useStorage('submitted')
  // const allKeys = await storage.getItems('')
  // const submitted = {}
  // const debuggerKeys = [
  //   { key: 'submitted', value: JSON.stringify(submitted, null, 2) }
  // ]
  return (
    debug && (
      <>
        <Button
          variant='outline'
          size='sm'
          position={'fixed'}
          zIndex={10}
          bottom={3}
          right={40}
          onClick={() => openTab()}
        >
          Open in tab
        </Button>
        <DrawerRoot size={'md'}>
          <DrawerBackdrop />
          <DrawerTrigger asChild>
            <Button
              variant='outline'
              size='sm'
              position={'fixed'}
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
              <Table.Root size='sm'>
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Key</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign='end'>
                      Value
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {/* {debuggerKeys.map((item) => (
                  <Table.Row key={item.key}>
                    <Table.Cell>{item.key}</Table.Cell>
                    <Table.Cell textAlign='end'>
                      <Code>{item.value}</Code>
                    </Table.Cell>
                  </Table.Row>
                ))} */}
                </Table.Body>
              </Table.Root>
            </DrawerBody>
          </DrawerContent>
        </DrawerRoot>
      </>
    )
  )
}

export { DebugDrawer }
