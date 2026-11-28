import { AppCard, AppCardHeader, PlanBadge } from '@/components/app'
import { FmtTag, goldColor } from '@/components/landing/primitives'
import {
  Alert,
  Badge,
  Button,
  Card,
  Flex,
  Grid,
  Icon,
  Input,
  InputGroup,
  List,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  LuCheck,
  LuDownload,
  LuHistory,
  LuInfo,
  LuSearch,
  LuTrash2
} from 'react-icons/lu'

import { historySamples } from './samples'

const plannedFeatures = [
  'Save lookups from the web app and extension',
  'Sync history across your devices',
  'Search and reopen past conversions',
  'Export your history as CSV'
]

const SampleRow = ({ sample }: { sample: (typeof historySamples)[number] }) => (
  <Flex
    alignItems='center'
    gap={{ base: 3, md: 4 }}
    borderTop='1px solid {colors.border}'
    paddingX={{ base: 4, md: 6 }}
    paddingY={3.5}
  >
    <FmtTag
      justifyContent='center'
      flexShrink={0}
      width='12'
      textTransform='uppercase'
    >
      {sample.format}
    </FmtTag>
    <Stack flex={1} gap={0.5}>
      <Text fontFamily='mono' fontSize='sm' fontWeight='semibold'>
        {sample.coordinate}
      </Text>
      <Text color='fg.muted' fontSize='xs'>
        {sample.placeName}
      </Text>
    </Stack>
    <Badge colorPalette='gray' hideBelow='sm' size='sm' variant='outline'>
      {sample.source}
    </Badge>
    <Text
      flexShrink={0}
      width='20'
      color='fg.subtle'
      fontSize='xs'
      textAlign='right'
    >
      {sample.savedAt}
    </Text>
  </Flex>
)

export const HistoryPreview = () => (
  <>
    <Alert.Root
      colorPalette='blue'
      status='info'
      variant='outline'
      rounded='xl'
    >
      <Alert.Indicator>
        <LuInfo />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>You&apos;re looking at sample lookups</Alert.Title>
        <Alert.Description>
          GeoSwap isn&apos;t saving your conversions yet. These examples show
          how saved and synced lookups will appear when History launches.
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>

    <Grid
      alignItems='start'
      gridGap={{ base: 6, md: 8 }}
      gridTemplateColumns={{ base: '1fr', xl: '1fr 300px' }}
    >
      <AppCard overflow='hidden'>
        <Card.Header
          flexDirection={{ base: 'column', sm: 'row' }}
          alignItems={{ base: 'stretch', sm: 'center' }}
          gap={3}
          paddingBottom={5}
        >
          <InputGroup
            flex={1}
            startElement={
              <Icon>
                <LuSearch />
              </Icon>
            }
          >
            <Input
              aria-label='Search saved lookups'
              disabled
              placeholder='Search saved lookups'
              size='sm'
            />
          </InputGroup>
          <Flex gap={2}>
            <Button disabled size='sm' variant='outline'>
              <LuDownload />
              Export CSV
            </Button>
            <Button disabled size='sm' variant='ghost'>
              <LuTrash2 />
              Clear
            </Button>
          </Flex>
        </Card.Header>
        <Text
          color='fg.muted'
          fontFamily='mono'
          fontSize='xs'
          fontWeight='bold'
          letterSpacing='0.04em'
          textTransform='uppercase'
          background='bg.muted'
          borderTop='1px solid {colors.border}'
          paddingX={{ base: 4, md: 6 }}
          paddingY={2.5}
        >
          Sample data
        </Text>
        {historySamples.map((sample) => (
          <SampleRow key={sample.id} sample={sample} />
        ))}
      </AppCard>

      <AppCard>
        <AppCardHeader
          badge={<PlanBadge tier='pro' />}
          description='Coming soon to GeoSwap Pro.'
          icon={LuHistory}
          title='Saved history'
        />
        <Card.Body>
          <List.Root gap={3} fontSize='sm' variant='plain'>
            {plannedFeatures.map((feature) => (
              <List.Item key={feature} alignItems='flex-start'>
                <List.Indicator asChild marginTop={0.5} color={goldColor}>
                  <LuCheck />
                </List.Indicator>
                {feature}
              </List.Item>
            ))}
          </List.Root>
        </Card.Body>
      </AppCard>
    </Grid>
  </>
)
