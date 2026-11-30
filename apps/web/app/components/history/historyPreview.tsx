import { useState } from 'react'
import { PlanBadge } from '@/components/app'
import { FmtTag, goldColor } from '@/components/landing/primitives'
import {
  Alert,
  Badge,
  Box,
  Button,
  chakra,
  Collapsible,
  Flex,
  Heading,
  Icon,
  IconButton,
  List,
  Separator,
  Span,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  LuCheck,
  LuChevronDown,
  LuDownload,
  LuInfo,
  LuSearch,
  LuTrash2
} from 'react-icons/lu'

import {
  groupHistory,
  historySamples,
  historySources,
  type HistoryFilter,
  type HistorySample
} from './samples'

const plannedFeatures = [
  'Save lookups from the web app and extension',
  'Sync history across your devices',
  'Search and reopen past conversions',
  'Export your history as CSV'
]

const filters: HistoryFilter[] = ['All', ...historySources]

const sourceDot = { Web: 'blue.solid', Extension: 'lime.solid' } as const

// A day's header row, like a Linear status group: full width, tinted, with
// the count, and it folds its rows away.
const groupColor = { base: 'gray.50', _dark: 'gray.800/40' }

const SampleRow = ({ sample }: { sample: HistorySample }) => (
  <Flex
    as='li'
    alignItems='center'
    gap={3}
    height='10'
    borderColor='border.muted'
    borderBottomWidth={1}
    _hover={{ background: groupColor }}
    paddingX={{ base: 4, md: 5 }}
  >
    <FmtTag
      justifyContent='center'
      flexShrink={0}
      width='12'
      textTransform='uppercase'
    >
      {sample.format}
    </FmtTag>
    <Text fontFamily='mono' fontSize='13px' fontWeight='semibold' truncate>
      {sample.coordinate}
    </Text>
    <Text color='fg.muted' fontSize='13px' hideBelow='md' truncate>
      {sample.placeName}
    </Text>
    <Badge
      flexShrink={0}
      marginStart='auto'
      colorPalette='gray'
      hideBelow='sm'
      rounded='full'
      size='sm'
      variant='outline'
    >
      <Box boxSize={1.5} background={sourceDot[sample.source]} rounded='full' />
      {sample.source}
    </Badge>
    <Text
      flexShrink={0}
      width='16'
      color='fg.subtle'
      fontSize='xs'
      textAlign='right'
    >
      {sample.savedAt}
    </Text>
  </Flex>
)

// The list fills the page panel: a filter toolbar, then the lookups grouped
// by day. Search and export are placeholders until History launches.
export const HistoryList = () => {
  const [filter, setFilter] = useState<HistoryFilter>('All')
  const groups = groupHistory(historySamples, filter)

  return (
    <Box>
      <Flex
        alignItems='center'
        gap={1.5}
        borderColor='border'
        borderBottomWidth={1}
        paddingX={{ base: 4, md: 5 }}
        paddingY={2.5}
      >
        {filters.map((option) => (
          <Button
            key={option}
            background={filter === option ? groupColor : undefined}
            aria-pressed={filter === option}
            colorPalette='gray'
            onClick={() => setFilter(option)}
            rounded='full'
            size='xs'
            variant={filter === option ? 'outline' : 'ghost'}
          >
            {option}
          </Button>
        ))}
        <Flex gap={1} marginStart='auto'>
          <IconButton
            aria-label='Search saved lookups (coming soon)'
            disabled
            size='xs'
            variant='ghost'
          >
            <LuSearch />
          </IconButton>
          <IconButton
            aria-label='Export history as CSV (coming soon)'
            disabled
            size='xs'
            variant='ghost'
          >
            <LuDownload />
          </IconButton>
          <IconButton
            aria-label='Clear history (coming soon)'
            disabled
            size='xs'
            variant='ghost'
          >
            <LuTrash2 />
          </IconButton>
        </Flex>
      </Flex>
      {groups.map(({ day, samples }) => (
        <Collapsible.Root key={day} defaultOpen>
          <Collapsible.Trigger asChild>
            <chakra.button
              alignItems='center'
              display='flex'
              gap={2}
              width='full'
              height='9'
              fontSize='13px'
              fontWeight='semibold'
              textAlign='start'
              background={groupColor}
              borderColor='border.muted'
              borderBottomWidth={1}
              cursor='pointer'
              focusVisibleRing='inside'
              paddingX={{ base: 4, md: 5 }}
            >
              <Icon
                boxSize={3.5}
                color='fg.muted'
                transition='transform 150ms'
                css={{
                  '[data-state=closed] &': { transform: 'rotate(-90deg)' }
                }}
              >
                <LuChevronDown />
              </Icon>
              {day}
              <Span color='fg.muted' fontWeight='normal'>
                {samples.length}
              </Span>
            </chakra.button>
          </Collapsible.Trigger>
          <Collapsible.Content>
            <Box as='ul' listStyleType='none'>
              {samples.map((sample) => (
                <SampleRow key={sample.id} sample={sample} />
              ))}
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      ))}
    </Box>
  )
}

// The right-hand rail: what History will be, and a note that the list holds
// sample lookups for now.
export const HistoryRail = ({ description }: { description: string }) => (
  <Stack gap={5} padding={5}>
    <Stack gap={2}>
      <Flex alignItems='center' gap={2}>
        <Heading as='h2' fontSize='sm' fontWeight='semibold'>
          Saved history
        </Heading>
        <PlanBadge tier='pro' />
      </Flex>
      <Text color='fg.muted' fontSize='sm'>
        {description}
      </Text>
    </Stack>
    <List.Root gap={2.5} fontSize='sm' variant='plain'>
      {plannedFeatures.map((feature) => (
        <List.Item key={feature} alignItems='flex-start'>
          <List.Indicator asChild marginTop={0.5} color={goldColor}>
            <LuCheck />
          </List.Indicator>
          {feature}
        </List.Item>
      ))}
    </List.Root>
    <Separator />
    <Alert.Root colorPalette='blue' status='info' size='sm' variant='subtle'>
      <Alert.Indicator>
        <LuInfo />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>These are sample lookups</Alert.Title>
        <Alert.Description>
          GeoSwap isn&apos;t saving your conversions yet. This is how saved and
          synced lookups will appear when History launches.
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  </Stack>
)
