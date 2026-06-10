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

import { readingIcons } from './converterPanel'
import { bentoFeatures, type BentoFeature } from './data'
import { MapPanel } from './mapPanel'
import { AxisChip, GradientText, nestedColor, raisedColor } from './primitives'
import { Section, SectionHead } from './section'

type Tone = 'blue' | 'lime'

const BentoIcon = ({
  icon,
  tone = 'blue'
}: {
  icon: IconType
  tone?: Tone
}) => (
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
    <Icon as={icon} boxSize={5} />
  </Flex>
)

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
  value,
  place
}: {
  axis: 'xy' | 'yx'
  value: string
  place: string
}) => {
  const lime = axis === 'yx'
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
        <Text fontSize='2xs' color={lime ? 'lime.fg' : 'blue.fg'} truncate>
          {place}
        </Text>
      </Box>
      <Icon
        as={lime ? readingIcons.ocean : readingIcons.land}
        boxSize={3.5}
        color={lime ? 'lime.solid' : 'blue.solid'}
      />
    </Flex>
  )
}

const Features = () => (
  <Section id='features'>
    <SectionHead
      tag='Capabilities'
      lead='Coordinates look simple until they come from five tools, three formats, and one spreadsheet with longitude first. GeoSwap is the checkpoint in between — detect, validate, convert, plot.'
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
              Signature
            </Badge>
          </Flex>
          <CardTitle>Two readings, never a silent guess</CardTitle>
          <CardDesc>
            When the first value is valid as both latitude and longitude,
            GeoSwap refuses to choose. It plots both interpretations side by
            side so you pick the right one.
          </CardDesc>
          <Flex flexDirection='column' gap={2} marginTop='auto' paddingTop={5}>
            <Text fontFamily='mono' fontSize='xs' color='fg.subtle'>
              input · <Span color='fg'>-75.1652, 39.9526</Span>
            </Text>
            <MiniReading
              axis='xy'
              value='39.9526, -75.1652'
              place='first value as longitude → Philadelphia, PA'
            />
            <MiniReading
              axis='yx'
              value='-75.1652, 39.9526'
              place='first value as latitude → Southern Ocean'
            />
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
                  <Icon
                    as={LuCornerDownRight}
                    color='blue.solid'
                    boxSize={3.5}
                  />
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
