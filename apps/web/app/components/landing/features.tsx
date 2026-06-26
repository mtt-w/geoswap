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
      alignItems='center'
      justifyContent='center'
      width='42px'
      height='42px'
      color={`${tone}.fg`}
      background={`${tone}.subtle`}
      border='1px solid'
      borderColor={`${tone}.muted`}
      rounded='md'
    >
      <Icon boxSize={5}>
        <BentoIconGlyph />
      </Icon>
    </Flex>
  )
}

const TierTag = ({ tier }: { tier: NonNullable<BentoFeature['tier']> }) => (
  <Badge
    fontFamily='mono'
    fontWeight='bold'
    textTransform='uppercase'
    colorPalette={tier === 'pro' ? 'yellow' : 'blue'}
    size='xs'
    variant='subtle'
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
    overflow='hidden'
    height='full'
    padding={padding}
    background={raisedColor}
    border='1px solid'
    borderColor='border'
    boxShadow='xs'
    _hover={{
      borderColor: { base: 'gray.300', _dark: 'gray.700' },
      boxShadow: 'md'
    }}
    transition='border-color 160ms ease, box-shadow 160ms ease'
    rounded='lg'
  >
    {children}
  </Flex>
)

const CardTitle = ({ children }: { children: string }) => (
  <Text marginTop={3.5} fontSize='lg' fontWeight='bold' letterSpacing='-0.02em'>
    {children}
  </Text>
)

const CardDesc = ({ children }: { children: string }) => (
  <Text marginTop={1.5} color='fg.muted' fontSize='sm' lineHeight='1.5'>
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
      background={nestedColor}
      border='1px solid'
      borderColor='border'
      paddingX={2.5}
      paddingY={2}
      rounded='md'
    >
      <AxisChip kind={axis} />
      <Box flex={1} minWidth={0} textAlign='left'>
        <Text fontFamily='mono' fontSize='xs' fontWeight='bold' truncate>
          {value}
        </Text>
        <Text color={`${color}.fg`} fontSize='2xs' truncate>
          {place}
        </Text>
      </Box>
      <Icon boxSize={3.5} color={`${color}.solid`}>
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
      gridGap={4}
      gridAutoRows='minmax(150px, auto)'
      gridTemplateColumns={{
        base: '1fr',
        md: 'repeat(2, 1fr)',
        lg: 'repeat(6, 1fr)'
      }}
    >
      {/* Featured — the signature ambiguity card */}
      <GridItem colSpan={{ base: 1, md: 2, lg: 4 }} rowSpan={{ lg: 2 }}>
        <FeatureCard>
          <Flex alignItems='flex-start' justifyContent='space-between'>
            <BentoIcon icon={LuGitCompareArrows} tone='lime' />
            <Badge
              fontFamily='mono'
              fontWeight='bold'
              textTransform='uppercase'
              colorPalette='lime'
              size='xs'
              variant='subtle'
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
            <Text color='fg.subtle' fontFamily='mono' fontSize='xs'>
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
              <Box paddingTop={6} paddingBottom={3.5} paddingX={6}>
                <BentoIcon icon={feature.icon} />
                <CardTitle>{feature.title}</CardTitle>
              </Box>
              <Box marginTop='auto' paddingBottom={4} paddingX={4}>
                <MapPanel lat={39.9526} lng={-75.1652} height={132} zoom={10} />
              </Box>
            </FeatureCard>
          </GridItem>
        ) : (
          <GridItem key={feature.title} colSpan={{ base: 1, md: 2, lg: 2 }}>
            <FeatureCard>
              <Flex alignItems='flex-start' justifyContent='space-between'>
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
                  alignItems='center'
                  gap={2}
                  marginTop='auto'
                  paddingTop={4}
                  fontFamily='mono'
                  fontSize='xs'
                >
                  <Icon boxSize={3.5} color='blue.solid'>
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
