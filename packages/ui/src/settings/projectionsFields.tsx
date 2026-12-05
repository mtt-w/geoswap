import {
  Badge,
  Combobox,
  Flex,
  IconButton,
  Portal,
  Span,
  Stack,
  Text,
  useFilter,
  useListCollection
} from '@chakra-ui/react'
import {
  crsDefinitions,
  crsShortName,
  findCrs,
  type CrsDefinition
} from '@geoswap/core'
import { LuX } from 'react-icons/lu'

import { Tooltip } from '../components/ui'
import { FmtTag } from '../converter/primitives'
import { SettingRow, SettingsSection } from './settingsSection'
import { trackRowStyle, TrackStack } from './track'

// Where a system applies, and how close its datum shift from WGS 84 is when
// EPSG states it. Systems on WGS 84 need no shift.
const projectionNote = ({ accuracy, region }: CrsDefinition) =>
  accuracy ? `${region} · ±${accuracy} m` : region

const ProBadge = () => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    colorPalette='yellow'
    size='xs'
    variant='subtle'
  >
    Pro
  </Badge>
)

// Searches the curated systems by name, place or EPSG code. Choosing one adds
// it; the systems already added are left out of the list. Typing highlights
// the first match, so Enter adds it.
const AddProjection = ({
  added,
  onAdd
}: {
  added: number[]
  onAdd: (code: number) => void
}) => {
  const { contains } = useFilter({ sensitivity: 'base' })
  const { collection, filter } = useListCollection<CrsDefinition>({
    initialItems: crsDefinitions.filter(({ code }) => !added.includes(code)),
    filter: contains,
    itemToString: ({ code, name, region }) => `EPSG:${code} ${name} ${region}`,
    itemToValue: ({ code }) => String(code)
  })

  return (
    <Combobox.Root
      width={{ base: 'full', sm: '280px' }}
      collection={collection}
      inputBehavior='autohighlight'
      onInputValueChange={(details) => filter(details.inputValue)}
      onValueChange={(details) => {
        const code = Number(details.value[0])
        if (findCrs(code)) onAdd(code)
      }}
      openOnClick
      positioning={{ placement: 'bottom-end', sameWidth: false }}
      selectionBehavior='clear'
      size='xs'
      value={[]}
    >
      <Combobox.Control>
        <Combobox.Input
          aria-label='Add a coordinate system'
          placeholder='Name, place or EPSG code'
        />
        <Combobox.IndicatorGroup>
          <Combobox.Trigger />
        </Combobox.IndicatorGroup>
      </Combobox.Control>
      <Portal>
        <Combobox.Positioner>
          <Combobox.Content width='340px' maxHeight='320px'>
            <Combobox.Empty>No matching systems</Combobox.Empty>
            {collection.items.map((definition) => (
              <Combobox.Item key={definition.code} item={definition}>
                <FmtTag flexShrink={0} width='12' justifyContent='center'>
                  {definition.code}
                </FmtTag>
                <Combobox.ItemText flex={1} display='grid'>
                  <Span truncate>{crsShortName(definition)}</Span>
                  <Span color='fg.muted' fontSize='xs' truncate>
                    {definition.region}
                  </Span>
                </Combobox.ItemText>
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Positioner>
      </Portal>
    </Combobox.Root>
  )
}

// The projected systems shown with each reading (Pro): national grids, state
// plane and other projections, from a curated list. Free accounts see the
// section as a Pro feature.
export const ProjectionsFields = ({
  canUseProjections,
  projections,
  save
}: {
  canUseProjections: boolean
  projections: number[]
  save: (projections: number[]) => void
}) => {
  const added = projections.flatMap((code) => findCrs(code) ?? [])

  if (!canUseProjections) {
    return (
      <SettingsSection aside={<ProBadge />} label='Projections'>
        <SettingRow
          description='Show each reading in national grids, state plane and other projected coordinate systems.'
          title='Available on Pro'
        />
      </SettingsSection>
    )
  }

  return (
    <SettingsSection
      aside={
        <Span color='fg.muted' fontSize='xs'>
          {added.length} added
        </Span>
      }
      label='Projections'
    >
      <Stack gap={3} padding={3}>
        <Flex
          alignItems={{ sm: 'center' }}
          justifyContent='space-between'
          flexDirection={{ base: 'column', sm: 'row' }}
          gap={3}
        >
          <Text color='fg.muted' fontSize='13px'>
            Shown as easting, northing, accurate to a few metres.
          </Text>
          <AddProjection
            // Remounts once the list changes, to leave out what was added.
            key={projections.join()}
            added={projections}
            onAdd={(code) => save([...projections, code])}
          />
        </Flex>
        {added.length ? (
          <TrackStack>
            {added.map((definition) => (
              <Flex key={definition.code} {...trackRowStyle(true)} rounded='md'>
                <FmtTag justifyContent='center' flexShrink={0} width='12'>
                  {definition.code}
                </FmtTag>
                <Text flex={1} fontSize='13px' truncate>
                  {crsShortName(definition)}
                </Text>
                <Text
                  flexShrink={0}
                  color='fg.muted'
                  fontSize='xs'
                  hideBelow='sm'
                >
                  {projectionNote(definition)}
                </Text>
                <Tooltip content={`Remove EPSG:${definition.code}`}>
                  <IconButton
                    aria-label={`Remove EPSG:${definition.code}`}
                    onClick={() =>
                      save(
                        projections.filter((code) => code !== definition.code)
                      )
                    }
                    size='2xs'
                    variant='ghost'
                  >
                    <LuX />
                  </IconButton>
                </Tooltip>
              </Flex>
            ))}
          </TrackStack>
        ) : null}
      </Stack>
    </SettingsSection>
  )
}
