import { Logo } from '@/components/ui'
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Icon,
  Link,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import {
  LuArrowRight,
  LuChrome,
  LuEyeOff,
  LuGlobe,
  LuShield
} from 'react-icons/lu'

import { LiveGlobe } from './liveGlobe'

const columns = [
  {
    heading: 'Product',
    links: ['Features', 'Formats', 'Pricing', 'Extension']
  },
  {
    heading: 'Formats',
    links: [
      'Decimal Degrees · DDM · Packed DDM',
      'DMS · Packed DMS · UTM',
      'MGRS · USNG · Maidenhead',
      'Geohash · Plus Code · GARS',
      'GEOREF · ECEF · GeoJSON · WKT'
    ]
  },
  { heading: 'Company', links: ['About', 'Privacy', 'Status', 'Contact'] }
]

const badges: [IconType, string][] = [
  [LuShield, 'Local-first'],
  [LuEyeOff, 'No telemetry'],
  [LuGlobe, 'WGS 84']
]

// Bold dark footer — final CTA + live globe over a pronounced brand-gradient
// glow rising from the bottom. Always dark, in both color modes.
const Footer = () => (
  <Box
    as='footer'
    position='relative'
    overflow='hidden'
    color='white'
    background='#0a1020'
    borderTopRadius={{ base: '24px', md: '48px' }}
    id='cta'
  >
    <Box
      position='absolute'
      backgroundImage='radial-gradient(130% 95% at 50% 132%, {colors.blue.400} 0%, {colors.blue.500} 24%, {colors.blue.600} 44%, {colors.blue.800} 60%, transparent 78%)'
      opacity={0.7}
      pointerEvents='none'
      aria-hidden
      inset={0}
    />
    <Box
      position='absolute'
      bottom='-34%'
      left='-12%'
      width='62%'
      height='120%'
      backgroundImage='radial-gradient(closest-side, {colors.blue.500}, transparent 72%)'
      opacity={0.4}
      pointerEvents='none'
      aria-hidden
      filter='blur(46px)'
    />

    <Box
      position='relative'
      maxWidth='1200px'
      paddingTop={{ base: 16, md: 24 }}
      paddingBottom={16}
      marginX='auto'
      paddingX={{ base: 5, md: 8 }}
    >
      <Grid
        alignItems='center'
        gridGap={{ base: 10, lg: 14 }}
        gridTemplateColumns={{
          base: '1fr',
          lg: 'minmax(0,1fr) minmax(0,440px)'
        }}
      >
        <Box>
          <Badge
            marginBottom={5}
            color='whiteAlpha.800'
            fontFamily='mono'
            fontWeight='bold'
            textTransform='uppercase'
            background='whiteAlpha.100'
            border='1px solid'
            borderColor='whiteAlpha.300'
            rounded='sm'
          >
            Free to start
          </Badge>
          <Heading
            as='h2'
            color='white'
            fontSize={{ base: '40px', md: '56px', lg: '64px' }}
            fontWeight='bold'
            lineHeight='0.98'
          >
            Convert your first
            <br />
            coordinate{' '}
            <Span
              color='transparent'
              bgGradient='to-r'
              backgroundClip='text'
              gradientFrom='blue.400'
              gradientTo='blue.200'
              gradientVia='blue.300'
            >
              now
            </Span>
          </Heading>
          <Text
            maxWidth='460px'
            marginTop={5}
            color='whiteAlpha.700'
            fontSize='lg'
            lineHeight='1.5'
          >
            Paste a coordinate, convert it to supported formats, and confirm the
            interpretation on a map. No account needed; parsing runs in your
            browser.
          </Text>
          <Flex flexWrap='wrap' gap={3} marginTop={7}>
            <Button
              color='gray.900'
              background='white'
              asChild
              rounded='md'
              size='lg'
            >
              <a href='#try'>
                Start converting{' '}
                <Icon>
                  <LuArrowRight />
                </Icon>
              </a>
            </Button>
            <Button
              color='white'
              borderColor='whiteAlpha.500'
              _hover={{ background: 'whiteAlpha.100' }}
              asChild
              rounded='md'
              size='lg'
              variant='outline'
            >
              <a href='#top'>
                <Icon>
                  <LuChrome />
                </Icon>{' '}
                Install GeoSwap
              </a>
            </Button>
          </Flex>
        </Box>
        <LiveGlobe />
      </Grid>

      <Grid
        gridGap={9}
        gridTemplateColumns={{ base: '1fr 1fr', lg: '1.6fr repeat(3, 1fr)' }}
        marginTop={20}
        paddingTop={10}
        borderColor='border'
        borderTop='1px solid {colors.blue.900}'
      >
        <Box gridColumn={{ base: '1 / -1', lg: 'auto' }}>
          <Box display='inline-flex' color='white'>
            <Logo height='25px' width='auto' />
          </Box>
          <Text
            maxWidth='250px'
            marginTop={3.5}
            color='whiteAlpha.600'
            fontSize='sm'
            lineHeight='1.5'
          >
            Parse, validate, and convert geospatial coordinates in your browser.
          </Text>
          <Flex flexWrap='wrap' gap={3.5} marginTop={4}>
            {badges.map(([icon, label]) => {
              const BadgeIcon = icon
              return (
                <Flex
                  key={label}
                  alignItems='center'
                  gap={1.5}
                  color='whiteAlpha.700'
                  fontSize='xs'
                >
                  <Icon boxSize={3.5} color='blue.300'>
                    <BadgeIcon />
                  </Icon>
                  {label}
                </Flex>
              )
            })}
          </Flex>
        </Box>
        {columns.map((column) => (
          <Box key={column.heading}>
            <Text
              marginBottom={3.5}
              color='white'
              fontFamily='mono'
              fontSize='xs'
              fontWeight='bold'
              letterSpacing='0.06em'
              textTransform='uppercase'
            >
              {column.heading}
            </Text>
            <Flex flexDirection='column' gap={2.5}>
              {column.links.map((label) =>
                column.heading === 'Formats' ? (
                  <Text key={label} color='whiteAlpha.700' fontSize='sm'>
                    {label}
                  </Text>
                ) : (
                  <Link
                    key={label}
                    color='whiteAlpha.700'
                    fontSize='sm'
                    _hover={{ color: 'white', textDecoration: 'none' }}
                    href='#top'
                  >
                    {label}
                  </Link>
                )
              )}
            </Flex>
          </Box>
        ))}
      </Grid>
      <Text
        marginTop={9}
        color='whiteAlpha.500'
        fontFamily='mono'
        fontSize='xs'
      >
        © 2026 GeoSwap · Latitude −90°…90° · Longitude −180°…180°
      </Text>
    </Box>
  </Box>
)

export { Footer }
