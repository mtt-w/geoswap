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
      'DD · DMS · DDM',
      'UTM · MGRS · USNG',
      'ECEF · Plus Code',
      'Maidenhead · Geohash'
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
    id='cta'
    position='relative'
    overflow='hidden'
    background='#0a1020'
    color='white'
    borderTopRadius={{ base: '24px', md: '48px' }}
  >
    <Box
      aria-hidden
      position='absolute'
      inset={0}
      pointerEvents='none'
      opacity={0.7}
      backgroundImage='radial-gradient(130% 95% at 50% 132%, {colors.blue.400} 0%, {colors.blue.500} 24%, {colors.blue.600} 44%, {colors.blue.800} 60%, transparent 78%)'
    />
    <Box
      aria-hidden
      position='absolute'
      left='-12%'
      bottom='-34%'
      width='62%'
      height='120%'
      opacity={0.4}
      filter='blur(46px)'
      pointerEvents='none'
      backgroundImage='radial-gradient(closest-side, {colors.blue.500}, transparent 72%)'
    />

    <Box
      position='relative'
      maxWidth='1200px'
      marginX='auto'
      paddingX={{ base: 5, md: 8 }}
      paddingTop={{ base: 16, md: 24 }}
      paddingBottom={16}
    >
      <Grid
        templateColumns={{ base: '1fr', lg: 'minmax(0,1fr) minmax(0,440px)' }}
        gap={{ base: 10, lg: 14 }}
        alignItems='center'
      >
        <Box>
          <Badge
            background='whiteAlpha.100'
            color='whiteAlpha.800'
            border='1px solid'
            borderColor='whiteAlpha.300'
            fontFamily='mono'
            fontWeight='bold'
            textTransform='uppercase'
            rounded='sm'
            marginBottom={5}
          >
            Free to start
          </Badge>
          <Heading
            as='h2'
            color='white'
            fontWeight='bold'
            lineHeight='0.98'
            fontSize={{ base: '40px', md: '56px', lg: '64px' }}
          >
            Convert your first
            <br />
            coordinate{' '}
            <Span
              bgGradient='to-r'
              gradientFrom='blue.400'
              gradientVia='blue.300'
              gradientTo='blue.200'
              bgClip='text'
              color='transparent'
            >
              now
            </Span>
          </Heading>
          <Text
            fontSize='lg'
            lineHeight='1.5'
            color='whiteAlpha.700'
            maxWidth='460px'
            marginTop={5}
          >
            Paste a coordinate, convert it to supported formats, and confirm the
            interpretation on a map. No account needed; parsing runs in your
            browser.
          </Text>
          <Flex gap={3} marginTop={7} flexWrap='wrap'>
            <Button
              asChild
              size='lg'
              rounded='md'
              background='white'
              color='gray.900'
            >
              <a href='#try'>
                Start converting{' '}
                <Icon>
                  <LuArrowRight />
                </Icon>
              </a>
            </Button>
            <Button
              asChild
              size='lg'
              rounded='md'
              variant='outline'
              color='white'
              borderColor='whiteAlpha.500'
              _hover={{ background: 'whiteAlpha.100' }}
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
        templateColumns={{ base: '1fr 1fr', lg: '1.6fr repeat(3, 1fr)' }}
        gap={9}
        marginTop={20}
        paddingTop={10}
        borderTop='1px solid'
        borderColor='whiteAlpha.200'
      >
        <Box gridColumn={{ base: '1 / -1', lg: 'auto' }}>
          <Box color='white' display='inline-flex'>
            <Logo height='25px' width='auto' />
          </Box>
          <Text
            fontSize='sm'
            color='whiteAlpha.600'
            marginTop={3.5}
            maxWidth='250px'
            lineHeight='1.5'
          >
            Parse, validate, and convert geospatial coordinates in your browser.
          </Text>
          <Flex gap={3.5} marginTop={4} flexWrap='wrap'>
            {badges.map(([icon, label]) => {
              const BadgeIcon = icon
              return (
                <Flex
                  key={label}
                  alignItems='center'
                  gap={1.5}
                  fontSize='xs'
                  color='whiteAlpha.700'
                >
                  <Icon color='blue.300' boxSize={3.5}>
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
              fontFamily='mono'
              fontSize='xs'
              fontWeight='bold'
              color='white'
              marginBottom={3.5}
              letterSpacing='0.06em'
              textTransform='uppercase'
            >
              {column.heading}
            </Text>
            <Flex flexDirection='column' gap={2.5}>
              {column.links.map((label) => (
                <Link
                  key={label}
                  href='#top'
                  fontSize='sm'
                  color='whiteAlpha.700'
                  _hover={{ color: 'white', textDecoration: 'none' }}
                >
                  {label}
                </Link>
              ))}
            </Flex>
          </Box>
        ))}
      </Grid>
      <Text
        marginTop={9}
        fontSize='xs'
        color='whiteAlpha.500'
        fontFamily='mono'
      >
        © 2026 GeoSwap · Latitude −90°…90° · Longitude −180°…180°
      </Text>
    </Box>
  </Box>
)

export { Footer }
