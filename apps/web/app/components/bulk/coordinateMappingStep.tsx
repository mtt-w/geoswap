import { useMemo } from 'react'
import type { CsvCoordinateMapping } from '@/lib/bulk/types'
import {
  Alert,
  createListCollection,
  Flex,
  SegmentGroup,
  Stack,
  Text
} from '@chakra-ui/react'

import type { BulkFileInspection } from './bulkFile'
import { CsvColumnSelect } from './csvColumnSelect'
import {
  fieldLabelStyle,
  fullWidthSegmentStyle,
  RailSection,
  rowCorners,
  RowStack,
  rowStyle
} from './railSection'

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

const layoutItems: Array<{
  label: string
  value: CsvCoordinateMapping['type']
}> = [
  { value: 'single', label: 'Single column' },
  { value: 'separate', label: 'Multi column' }
]

// The first few values the chosen columns hold, so the mapping is easy to
// check at a glance.
const SampleValues = ({ values }: { values: string[] }) => (
  <Stack gap={1.5}>
    <Text {...fieldLabelStyle}>Sample values</Text>
    <RowStack>
      {values.map((value, index) => (
        <Flex
          key={`${index}-${value}`}
          {...rowStyle}
          {...rowCorners(index, values.length)}
          minHeight='8'
        >
          <Text fontFamily='mono' fontSize='xs' truncate>
            {value}
          </Text>
        </Flex>
      ))}
    </RowStack>
  </Stack>
)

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
  const samples = inspection.sampleRows.slice(0, 3)

  // TXT and GeoJSON have nothing to choose: one coordinate per line, or each
  // Point's own geometry. The rail only shows sections with settings.
  if (inspection.fileType !== 'csv') return null

  return (
    <RailSection label='Column mapping'>
      <SegmentGroup.Root
        {...fullWidthSegmentStyle}
        aria-label='Coordinate layout'
        onValueChange={(details) =>
          onCsvMappingTypeChange(details.value as CsvCoordinateMapping['type'])
        }
        size='sm'
        value={csvMappingType}
      >
        <SegmentGroup.Indicator />
        <SegmentGroup.Items items={layoutItems} />
      </SegmentGroup.Root>

      {csvMappingType === 'single' ? (
        <>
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
            <SampleValues
              values={samples.map((row) => row[coordinateColumn] || 'Empty')}
            />
          ) : null}
        </>
      ) : (
        <>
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
          {!separateColumnsAreDistinct ? (
            <Alert.Root size='sm' status='error' variant='subtle'>
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Choose different columns</Alert.Title>
                <Alert.Description>
                  Latitude, longitude, and altitude cannot share a column.
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>
          ) : null}
          {latitudeColumn && longitudeColumn ? (
            <SampleValues
              values={samples.map(
                (row) =>
                  `${row[latitudeColumn] || 'Empty'}, ${row[longitudeColumn] || 'Empty'}${
                    altitudeColumn ? `, ${row[altitudeColumn] || 'Empty'}` : ''
                  }`
              )}
            />
          ) : null}
        </>
      )}
    </RailSection>
  )
}
