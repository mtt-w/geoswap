import { readingIcons } from '@/components/converter'
import { MapPanel } from '@/components/maps'
import {
  Badge,
  Box,
  Flex,
  Grid,
  GridItem,
  Icon,
  Span,
  Text
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuCornerDownRight, LuGitCompareArrows, LuMap } from 'react-icons/lu'

import { ambiguityExample, bentoFeatures, type BentoFeature } from './data'
import { AxisChip, GradientText, nestedColor, raisedColor } from './primitives'
import { Section, SectionHead } from './section'

type Tone = 'blue' | 'lime'

const BentoIcon = ({
  icon,
  tone = 'blue'
}: {
  icon: IconType
  tone?: Tone
}) => {
  const BentoIconGlyph = icon
  return (
    <Flex
      width='42px'
      height='42px'
      rounded='md'
      alignItems='center'
      justifyContent='center'
      background={`${tone}.subtle`}
      color={`${tone}.fg`}
      border='1px solid'
      borderColor={`${tone}.muted`}
    >
      <Icon boxSize={5}>
        <BentoIconGlyph />
      </Icon>
    </Flex>
  )
}

const TierTag = ({ tier }: { tier: NonNullable<BentoFeature['tier']> }) => (
  <Badge
    colorPalette={tier === 'pro' ? 'yellow' : 'blue'}
    variant='subtle'
    size='xs'
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
  >
    {tier}
  </Badge>
)

const FeatureCard = ({
  children,
  padding = 6
}: {
  children: React.ReactNode
  padding?: number
}) => (
  <Flex
    flexDirection='column'
    height='full'
    padding={padding}
    background={raisedColor}
    border='1px solid'
    borderColor='border'
    rounded='lg'
    boxShadow='xs'
    overflow='hidden'
    transition='border-color 160ms ease, box-shadow 160ms ease'
    _hover={{
      borderColor: { base: 'gray.300', _dark: 'gray.700' },
      boxShadow: 'md'
    }}
  >
    {children}
  </Flex>
)

const CardTitle = ({ children }: { children: string }) => (
  <Text fontSize='lg' fontWeight='bold' letterSpacing='-0.02em' marginTop={3.5}>
    {children}
  </Text>
)

const CardDesc = ({ children }: { children: string }) => (
  <Text fontSize='sm' lineHeight='1.5' color='fg.muted' marginTop={1.5}>
    {children}
  </Text>
)

const MiniReading = ({
  axis,
  color,
  value,
  place
}: {
  axis: 'xy' | 'yx'
  color: 'blue' | 'lime'
  value: string
  place: string
}) => {
  const isYx = axis === 'yx'
  const ReadingIcon = isYx ? readingIcons.ocean : readingIcons.land
  return (
    <Flex
      alignItems='center'
      gap={2}
      paddingX={2.5}
      paddingY={2}
      background={nestedColor}
      border='1px solid'
      borderColor='border'
      rounded='md'
    >
      <AxisChip kind={axis} />
      <Box minWidth={0} flex={1} textAlign='left'>
        <Text fontFamily='mono' fontSize='xs' fontWeight='bold' truncate>
          {value}
        </Text>
        <Text fontSize='2xs' color={`${color}.fg`} truncate>
          {place}
        </Text>
      </Box>
      <Icon color={`${color}.solid`} boxSize={3.5}>
        <ReadingIcon />
      </Icon>
    </Flex>
  )
}

const Features = () => (
  <Section id='features'>
    <SectionHead
      tag='Capabilities'
      lead='Coordinates move between tools, formats, and spreadsheets with different order conventions. GeoSwap detects the format, validates ranges, converts supported notations, and shows the interpreted location on a map.'
      marginBottom={12}
    >
      Convert coordinates the way each tool needs them
    </SectionHead>

    <Grid
      templateColumns={{
        base: '1fr',
        md: 'repeat(2, 1fr)',
        lg: 'repeat(6, 1fr)'
      }}
      autoRows='minmax(150px, auto)'
      gap={4}
    >
      {/* Featured — the signature ambiguity card */}
      <GridItem colSpan={{ base: 1, md: 2, lg: 4 }} rowSpan={{ lg: 2 }}>
        <FeatureCard>
          <Flex justifyContent='space-between' alignItems='flex-start'>
            <BentoIcon icon={LuGitCompareArrows} tone='lime' />
            <Badge
              colorPalette='lime'
              variant='subtle'
              size='xs'
              fontFamily='mono'
              fontWeight='bold'
              textTransform='uppercase'
            >
              Core feature
            </Badge>
          </Flex>
          <CardTitle>See both coordinate order possibilities</CardTitle>
          <CardDesc>
            When the first value could be either longitude or latitude, GeoSwap
            shows both interpretations side by side instead of guessing.
          </CardDesc>
          <Flex flexDirection='column' gap={2} marginTop='auto' paddingTop={5}>
            <Text fontFamily='mono' fontSize='xs' color='fg.subtle'>
              input · <Span color='fg'>{ambiguityExample.input}</Span>
            </Text>
            {ambiguityExample.readings.map((reading) => (
              <MiniReading
                key={reading.axis}
                axis={reading.axis}
                color={reading.color}
                value={ambiguityExample.input}
                place={reading.place}
              />
            ))}
          </Flex>
        </FeatureCard>
      </GridItem>

      {bentoFeatures.map((feature) =>
        feature.icon === LuMap ? (
          // Map preview card embeds a live mini-map
          <GridItem key={feature.title} colSpan={{ base: 1, md: 2, lg: 2 }}>
            <FeatureCard padding={0}>
              <Box paddingX={6} paddingTop={6} paddingBottom={3.5}>
                <BentoIcon icon={feature.icon} />
                <CardTitle>{feature.title}</CardTitle>
              </Box>
              <Box paddingX={4} paddingBottom={4} marginTop='auto'>
                <MapPanel lat={39.9526} lng={-75.1652} height={132} zoom={10} />
              </Box>
            </FeatureCard>
          </GridItem>
        ) : (
          <GridItem key={feature.title} colSpan={{ base: 1, md: 2, lg: 2 }}>
            <FeatureCard>
              <Flex justifyContent='space-between' alignItems='flex-start'>
                <BentoIcon
                  icon={feature.icon}
                  tone={feature.tier === 'pro' ? 'lime' : 'blue'}
                />
                {feature.tier && <TierTag tier={feature.tier} />}
              </Flex>
              <CardTitle>{feature.title}</CardTitle>
              <CardDesc>{feature.description}</CardDesc>
              {feature.title === 'Reverse geocoding' && (
                <Flex
                  marginTop='auto'
                  paddingTop={4}
                  alignItems='center'
                  gap={2}
                  fontFamily='mono'
                  fontSize='xs'
                >
                  <Icon color='blue.solid' boxSize={3.5}>
                    <LuCornerDownRight />
                  </Icon>
                  Philadelphia, PA, US
                </Flex>
              )}
            </FeatureCard>
          </GridItem>
        )
      )}
    </Grid>
  </Section>
)

export { BentoIcon, CardDesc, CardTitle, FeatureCard, Features }
