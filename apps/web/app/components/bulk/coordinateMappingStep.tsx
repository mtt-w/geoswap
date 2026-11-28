import { useMemo } from 'react'
import type { CsvCoordinateMapping } from '@/lib/bulk/types'
import {
  Alert,
  Box,
  Code,
  createListCollection,
  RadioCard,
  SimpleGrid,
  Stack,
  Text
} from '@chakra-ui/react'

import type { BulkFileInspection } from './bulkFile'
import { CsvColumnSelect } from './csvColumnSelect'
import { RailSection } from './railSection'

interface CoordinateMappingStepProps {
  altitudeColumn: string
  coordinateColumn: string
  csvMappingType: CsvCoordinateMapping['type']
  inspection: BulkFileInspection
  latitudeColumn: string
  longitudeColumn: string
  onAltitudeColumnChange: (value: string) => void
  onCoordinateColumnChange: (value: string) => void
  onCsvMappingTypeChange: (value: CsvCoordinateMapping['type']) => void
  onLatitudeColumnChange: (value: string) => void
  onLongitudeColumnChange: (value: string) => void
  separateColumnsAreDistinct: boolean
}

export const CoordinateMappingStep = ({
  altitudeColumn,
  coordinateColumn,
  csvMappingType,
  inspection,
  latitudeColumn,
  longitudeColumn,
  onAltitudeColumnChange,
  onCoordinateColumnChange,
  onCsvMappingTypeChange,
  onLatitudeColumnChange,
  onLongitudeColumnChange,
  separateColumnsAreDistinct
}: CoordinateMappingStepProps) => {
  const headerCollection = useMemo(
    () =>
      createListCollection({
        items: inspection.headers.map((header) => ({
          label: header,
          value: header
        }))
      }),
    [inspection.headers]
  )

  return (
    <RailSection
      description={
        inspection.fileType === 'csv'
          ? 'Choose one combined coordinate column or map latitude and longitude separately.'
          : inspection.fileType === 'txt'
            ? 'Each line of the text file is read as one complete coordinate.'
            : 'GeoJSON Point geometry already uses standardized X,Y order.'
      }
      step={1}
      title='Map the coordinate data'
    >
      {inspection.fileType === 'csv' ? (
        <>
          <RadioCard.Root
            colorPalette='blue'
            name='csvMappingType'
            onValueChange={(details) =>
              onCsvMappingTypeChange(
                details.value as CsvCoordinateMapping['type']
              )
            }
            value={csvMappingType}
            size='sm'
            variant='surface'
          >
            <RadioCard.Label fontSize='sm' fontWeight='medium'>
              Coordinate layout
            </RadioCard.Label>
            <SimpleGrid
              gap={3}
              marginTop={2}
              columns={{ base: 1, md: 2, lg: 1 }}
            >
              <RadioCard.Item value='single'>
                <RadioCard.ItemHiddenInput />
                <RadioCard.ItemControl height='full'>
                  <RadioCard.ItemContent>
                    <RadioCard.ItemText>
                      One coordinate column
                    </RadioCard.ItemText>
                    <RadioCard.ItemDescription>
                      A complete coordinate or grid reference per row
                    </RadioCard.ItemDescription>
                  </RadioCard.ItemContent>
                  <RadioCard.ItemIndicator />
                </RadioCard.ItemControl>
              </RadioCard.Item>
              <RadioCard.Item value='separate'>
                <RadioCard.ItemHiddenInput />
                <RadioCard.ItemControl height='full'>
                  <RadioCard.ItemContent>
                    <RadioCard.ItemText>
                      Separate latitude and longitude
                    </RadioCard.ItemText>
                    <RadioCard.ItemDescription>
                      Decimal columns with optional altitude
                    </RadioCard.ItemDescription>
                  </RadioCard.ItemContent>
                  <RadioCard.ItemIndicator />
                </RadioCard.ItemControl>
              </RadioCard.Item>
            </SimpleGrid>
          </RadioCard.Root>

          {csvMappingType === 'single' ? (
            <Stack gap={4}>
              <CsvColumnSelect
                collection={headerCollection}
                helperText={`${inspection.headers.length} columns detected`}
                label='Coordinate column'
                name='coordinateColumn'
                onValueChange={onCoordinateColumnChange}
                placeholder='Choose a column'
                value={coordinateColumn}
              />

              {coordinateColumn ? (
                <Box>
                  <Text marginBottom={2} fontSize='sm' fontWeight='medium'>
                    Sample values
                  </Text>
                  <Stack gap={2}>
                    {inspection.sampleRows.slice(0, 3).map((row, index) => (
                      <Code
                        key={`${index}-${row[coordinateColumn] ?? ''}`}
                        display='block'
                        width='full'
                        padding={2}
                        overflowWrap='anywhere'
                        variant='subtle'
                      >
                        {row[coordinateColumn] || 'Empty value'}
                      </Code>
                    ))}
                  </Stack>
                </Box>
              ) : null}
            </Stack>
          ) : (
            <Stack gap={4}>
              <SimpleGrid gap={4} columns={{ base: 1, md: 3, lg: 1 }}>
                <CsvColumnSelect
                  collection={headerCollection}
                  label='Latitude column'
                  name='latitudeColumn'
                  onValueChange={onLatitudeColumnChange}
                  placeholder='Choose latitude'
                  value={latitudeColumn}
                />
                <CsvColumnSelect
                  collection={headerCollection}
                  label='Longitude column'
                  name='longitudeColumn'
                  onValueChange={onLongitudeColumnChange}
                  placeholder='Choose longitude'
                  value={longitudeColumn}
                />
                <CsvColumnSelect
                  collection={headerCollection}
                  helperText='Optional, in meters'
                  label='Altitude column'
                  name='altitudeColumn'
                  onValueChange={onAltitudeColumnChange}
                  optional
                  placeholder='No altitude column'
                  value={altitudeColumn}
                />
              </SimpleGrid>

              {!separateColumnsAreDistinct ? (
                <Alert.Root status='error' variant='subtle'>
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>Choose different columns</Alert.Title>
                    <Alert.Description>
                      Latitude, longitude, and altitude cannot use the same CSV
                      column.
                    </Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              ) : null}

              {latitudeColumn && longitudeColumn ? (
                <Box>
                  <Text marginBottom={2} fontSize='sm' fontWeight='medium'>
                    Sample values
                  </Text>
                  <Stack gap={2}>
                    {inspection.sampleRows.slice(0, 3).map((row, index) => (
                      <Code
                        key={`${index}-${row[latitudeColumn] ?? ''}-${row[longitudeColumn] ?? ''}`}
                        display='block'
                        width='full'
                        padding={2}
                        overflowWrap='anywhere'
                        variant='subtle'
                      >
                        Lat {row[latitudeColumn] || 'Empty'} · Lng{' '}
                        {row[longitudeColumn] || 'Empty'}
                        {altitudeColumn
                          ? ` · Alt ${row[altitudeColumn] || 'Empty'}`
                          : ''}
                      </Code>
                    ))}
                  </Stack>
                </Box>
              ) : null}
            </Stack>
          )}
        </>
      ) : inspection.fileType === 'txt' ? (
        <Alert.Root status='info' variant='subtle'>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>One coordinate per line</Alert.Title>
            <Alert.Description>
              There is no header row, so the first line is converted too. Lines
              are not split on commas or tabs.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      ) : (
        <Alert.Root status='info' variant='subtle'>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Geometry order is automatic</Alert.Title>
            <Alert.Description>
              GeoSwap reads each Point as longitude, latitude and preserves the
              original feature properties.
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
    </RailSection>
  )
}
