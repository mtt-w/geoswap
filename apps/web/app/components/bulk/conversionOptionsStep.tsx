import { useMemo, useState } from 'react'
import { AxisChip, FmtTag } from '@/components/landing/primitives'
import type { CoordinateOutputOrder } from '@/lib/bulk/constants'
import type { OrderMode } from '@/lib/bulk/types'
import {
  Box,
  Button,
  Collapsible,
  Flex,
  HStack,
  RadioCard,
  SimpleGrid,
  Stack,
  Text,
  Wrap
} from '@chakra-ui/react'
import type { BasicPrecisionLevel } from '@geoswap/core'
import { LuChevronDown } from 'react-icons/lu'

import {
  allFormatSelections,
  selectedBulkFormats,
  type BulkFormatOption,
  type FormatSelections
} from './bulkFormTypes'
import { FormatSwitchCard } from './formatSwitchCard'
import { FormattingOptions } from './formattingOptions'
import { RailSection } from './railSection'

interface ConversionOptionsStepProps {
  formatOptions: BulkFormatOption[]
  formatSelections: FormatSelections
  onFormatCheckedChange: (format: string, checked: boolean) => void
  onFormatSelectionsChange: (selections: FormatSelections) => void
  onOrderChange: (order: OrderMode) => void
  onPadDecimalsChange: (checked: boolean) => void
  onPrecisionChange: (precision: BasicPrecisionLevel) => void
  onOutputOrderCheckedChange: (
    format: string,
    order: CoordinateOutputOrder,
    checked: boolean
  ) => void
  order: OrderMode
  padDecimals: boolean
  precision: BasicPrecisionLevel
  showOrderOptions: boolean
}

interface FormatGroupDefinition {
  formats: string[]
  title: string
}

const orderOptions: Array<{
  description: string
  label: string
  value: OrderMode
}> = [
  {
    value: 'yx',
    label: 'Prefer Y, X',
    description: 'Treat the first value as latitude'
  },
  {
    value: 'xy',
    label: 'Prefer X, Y',
    description: 'Treat the first value as longitude'
  },
  {
    value: 'both',
    label: 'Include both',
    description: 'Keep both interpretations and flag invalid rows'
  }
]

const formatGroupDefinitions: FormatGroupDefinition[] = [
  {
    title: 'Latitude and longitude',
    formats: ['DD', 'DDM', 'PDDM', 'DMS', 'PDMS']
  },
  {
    title: 'Grid systems',
    formats: ['UTM', 'MGRS', 'USNG']
  },
  {
    title: 'Location codes',
    formats: ['GRID', 'GEO', 'PLUS', 'GARS', 'GEOREF']
  },
  {
    title: 'Structured formats',
    formats: ['ECEF', 'JSON', 'WKT']
  }
]

export const ConversionOptionsStep = ({
  formatOptions,
  formatSelections,
  onFormatCheckedChange,
  onFormatSelectionsChange,
  onOrderChange,
  onOutputOrderCheckedChange,
  onPadDecimalsChange,
  onPrecisionChange,
  order,
  padDecimals,
  precision,
  showOrderOptions
}: ConversionOptionsStepProps) => {
  const formatGroups = useMemo(() => {
    const optionsByValue = new Map(
      formatOptions.map((format) => [format.value, format])
    )
    const groupedValues = new Set(
      formatGroupDefinitions.flatMap(({ formats }) => formats)
    )
    const groups = formatGroupDefinitions
      .map(({ formats, title }) => ({
        title,
        formats: formats.flatMap((value) => {
          const format = optionsByValue.get(value)
          return format ? [format] : []
        })
      }))
      .filter(({ formats }) => formats.length > 0)
    const ungroupedFormats = formatOptions.filter(
      ({ value }) => !groupedValues.has(value)
    )

    return ungroupedFormats.length > 0
      ? [...groups, { title: 'Other formats', formats: ungroupedFormats }]
      : groups
  }, [formatOptions])
  const [formatsOpen, setFormatsOpen] = useState(false)
  const selectedFormatTokens = selectedBulkFormats(
    formatOptions,
    formatSelections
  )
  const selectedFormatCount = formatOptions.filter(
    ({ value }) => formatSelections[value] !== undefined
  ).length

  return (
    <RailSection
      description={
        showOrderOptions
          ? 'Choose how ambiguous coordinate pairs are handled and which conversions to include.'
          : 'Choose which converted coordinate formats to include.'
      }
      step={2}
      title='Choose conversions'
    >
      {showOrderOptions ? (
        <RadioCard.Root
          colorPalette='blue'
          name='coordinateOrder'
          onValueChange={(details) => onOrderChange(details.value as OrderMode)}
          value={order}
          size='sm'
          variant='surface'
        >
          <RadioCard.Label fontSize='sm' fontWeight='medium'>
            Ambiguous coordinate handling
          </RadioCard.Label>
          <SimpleGrid gap={3} marginTop={2} columns={{ base: 1, md: 3, lg: 1 }}>
            {orderOptions.map((option) => (
              <RadioCard.Item key={option.value} value={option.value}>
                <RadioCard.ItemHiddenInput />
                <RadioCard.ItemControl height='full'>
                  <RadioCard.ItemContent>
                    <RadioCard.ItemText
                      alignItems='center'
                      display='flex'
                      gap={2}
                    >
                      {option.label}
                      {option.value === 'xy' ? null : <AxisChip kind='yx' />}
                      {option.value === 'yx' ? null : <AxisChip kind='xy' />}
                    </RadioCard.ItemText>
                    <RadioCard.ItemDescription>
                      {option.description}
                    </RadioCard.ItemDescription>
                  </RadioCard.ItemContent>
                  <RadioCard.ItemIndicator />
                </RadioCard.ItemControl>
              </RadioCard.Item>
            ))}
          </SimpleGrid>
        </RadioCard.Root>
      ) : null}

      <FormattingOptions
        onPadDecimalsChange={onPadDecimalsChange}
        onPrecisionChange={onPrecisionChange}
        padDecimals={padDecimals}
        precision={precision}
      />

      <Collapsible.Root
        onOpenChange={(details) => setFormatsOpen(details.open)}
        open={formatsOpen}
      >
        <Flex
          alignItems={{ base: 'flex-start', sm: 'center', lg: 'flex-start' }}
          justifyContent='space-between'
          flexDirection={{ base: 'column', sm: 'row', lg: 'column' }}
          gap={2}
          marginBottom={3}
        >
          <Box>
            <Text fontSize='sm' fontWeight='medium'>
              Output formats
            </Text>
            <Text color='fg.muted' fontSize='sm'>
              {selectedFormatCount} of {formatOptions.length} selected
            </Text>
          </Box>
          <HStack>
            <Button
              disabled={selectedFormatCount === formatOptions.length}
              onClick={() =>
                onFormatSelectionsChange(allFormatSelections(formatOptions))
              }
              size='xs'
              type='button'
              variant='subtle'
            >
              Select all
            </Button>
            <Button
              disabled={selectedFormatCount === 0}
              onClick={() => onFormatSelectionsChange({})}
              size='xs'
              type='button'
              variant='subtle'
            >
              Deselect all
            </Button>
            <Collapsible.Trigger asChild>
              <Button size='xs' type='button' variant='ghost'>
                {formatsOpen ? 'Hide' : 'Edit'}
                <Collapsible.Indicator
                  transition='transform 0.2s'
                  _open={{ transform: 'rotate(180deg)' }}
                >
                  <LuChevronDown />
                </Collapsible.Indicator>
              </Button>
            </Collapsible.Trigger>
          </HStack>
        </Flex>

        {formatsOpen ? null : (
          <Wrap gap={1.5}>
            {selectedFormatTokens.map((token) => (
              <FmtTag key={token} colorPalette='gray'>
                {token.replace('_', ' ')}
              </FmtTag>
            ))}
          </Wrap>
        )}

        <Collapsible.Content>
          <Stack gap={5}>
            {formatGroups.map((group) => (
              <Box key={group.title} as='section'>
                <Text
                  marginBottom={2}
                  color='fg.muted'
                  fontSize='xs'
                  fontWeight='semibold'
                  letterSpacing='wide'
                  textTransform='uppercase'
                >
                  {group.title}
                </Text>
                <SimpleGrid gap={2} columns={{ base: 1, md: 2, lg: 1 }}>
                  {group.formats.map((format) => (
                    <FormatSwitchCard
                      format={format}
                      key={format.value}
                      onFormatCheckedChange={onFormatCheckedChange}
                      onOutputOrderCheckedChange={onOutputOrderCheckedChange}
                      selection={formatSelections[format.value]}
                    />
                  ))}
                </SimpleGrid>
              </Box>
            ))}
          </Stack>
        </Collapsible.Content>
      </Collapsible.Root>
    </RailSection>
  )
}
