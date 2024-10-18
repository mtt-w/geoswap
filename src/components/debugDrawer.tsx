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

import { useStorage } from '@plasmohq/storage/hook'

const DebugDrawer = () => {
  const [inputRaw, _ir, { isLoading: irLoading }] =
    useStorage<string>('inputRaw')
  const [inputTrim, _it, { isLoading: itLoading }] =
    useStorage<string>('inputTrim')
  const [coordinates, _co, { isLoading: coLoading }] = useStorage('coordinates')
  const [submitted, _su, { isLoading: suLoading }] = useStorage('submitted')
  const debuggerKeys = [
    { key: 'inputRaw', value: inputRaw },
    { key: 'inputTrim', value: inputTrim },
    { key: 'coordinates', value: JSON.stringify(coordinates, null, 2) },
    { key: 'submitted', value: JSON.stringify(submitted, null, 2) }
  ]

  return (
    <DrawerRoot size={'md'}>
      <DrawerBackdrop />
      <DrawerTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          position={'fixed'}
          zIndex={1}
          bottom={3}
          right={3}
        >
          Open Debugger
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerCloseTrigger />
        <DrawerHeader>
          <DrawerTitle>Storage Keys</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <Table.Root size='sm'>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Key</Table.ColumnHeader>
                <Table.ColumnHeader textAlign='end'>Value</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {debuggerKeys.map((item) => (
                <Table.Row key={item.key}>
                  <Table.Cell>{item.key}</Table.Cell>
                  <Table.Cell textAlign='end'>
                    <Code>{item.value}</Code>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </DrawerBody>
      </DrawerContent>
    </DrawerRoot>
  )
}

export { DebugDrawer }
