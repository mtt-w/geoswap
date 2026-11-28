import { gizaRows } from '@/components/landing/gizaRows'
import { pageColor } from '@/components/landing/primitives'
import {
  MicroLabel,
  Section,
  SectionHeading
} from '@/components/landing/section'
import { Flex, Table, Text } from '@chakra-ui/react'

const headerStyle = {
  paddingX: 4,
  paddingY: 3,
  color: 'fg.muted',
  fontFamily: 'mono',
  fontSize: '11px',
  fontWeight: 'medium',
  letterSpacing: '0.06em',
  textTransform: 'uppercase'
} as const

const cellStyle = { paddingX: 4, paddingY: '11px' } as const

const Formats = () => (
  <Section
    id='formats'
    borderTop='1px solid'
    borderBottom='1px solid'
    borderColor='border'
    innerProps={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}
  >
    <Flex flexDirection='column' flex='1 1 320px' gap={4} maxWidth='400px'>
      <MicroLabel>Formats</MicroLabel>
      <SectionHeading>
        One point,
        <br />
        sixteen notations.
      </SectionHeading>
      <Text color='fg.muted' lineHeight='1.55'>
        Every row below is the Great Pyramid of Giza. Paste any of them and
        GeoSwap returns the rest.
      </Text>
    </Flex>
    <Table.ScrollArea
      flex='999 1 560px'
      maxWidth='full'
      background={pageColor}
      border='1px solid'
      borderColor='border'
      overflowX='auto'
      rounded='lg'
      role='region'
      aria-label='Coordinate formats for the Great Pyramid of Giza'
      tabIndex={0}
    >
      <Table.Root size='sm'>
        <Table.Header>
          <Table.Row background='transparent'>
            <Table.ColumnHeader {...headerStyle}>Notation</Table.ColumnHeader>
            <Table.ColumnHeader {...headerStyle}>Code</Table.ColumnHeader>
            <Table.ColumnHeader {...headerStyle}>Value</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {gizaRows.map((row) => (
            <Table.Row key={row.abbr} background='transparent'>
              <Table.Cell {...cellStyle} whiteSpace='nowrap'>
                {row.label}
              </Table.Cell>
              <Table.Cell
                {...cellStyle}
                color='fg.muted'
                fontFamily='mono'
                fontSize='xs'
              >
                {row.abbr}
              </Table.Cell>
              <Table.Cell
                {...cellStyle}
                fontFamily='mono'
                fontSize='13px'
                whiteSpace='nowrap'
              >
                {row.value}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  </Section>
)

export { Formats }
