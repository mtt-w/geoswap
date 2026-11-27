import { Logo } from '@/components/ui'
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Group,
  Heading,
  Icon,
  Link,
  SimpleGrid,
  Span,
  Text
} from '@chakra-ui/react'
import type { IconType } from 'react-icons'
import { LuArrowRight, LuEyeOff, LuGlobe, LuShield } from 'react-icons/lu'

import { ExtensionInstallButton } from './extensionInstallButton'
import { extensionStores, type ExtensionStore } from './extensionStore'
import { LiveGlobe } from './liveGlobe'

const columns = [
  {
    heading: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Formats', href: '#try' },
      { label: 'Pricing', href: '#pricing' },
      {
        label: extensionStores.chrome.storeName,
        href: extensionStores.chrome.url
      },
      {
        label: extensionStores.firefox.storeName,
        href: extensionStores.firefox.url
      }
    ]
  },
  {
    heading: 'Company',
    links: ['About', 'Privacy', 'Status', 'Contact'].map((label) => ({
      label,
      href: '#top'
    }))
  }
]

const badges: [IconType, string][] = [
  [LuShield, 'Local-first'],
  [LuEyeOff, 'No telemetry'],
  [LuGlobe, 'WGS 84']
]

// Bold dark footer — final CTA + live globe over a pronounced brand-gradient
// glow rising from the bottom. Always dark, in both color modes.
const footerFormats = [
  'Decimal Degrees',
  'DDM',
  'Packed DDM',
  'DMS',
  'Packed DMS',
  'UTM',
  'MGRS',
  'USNG',
  'Maidenhead',
  'Geohash',
  'Plus Code',
  'GARS',
  'GEOREF',
  'ECEF',
  'GeoJSON',
  'WKT'
]

const Footer = ({ preferredStore }: { preferredStore: ExtensionStore }) => (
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
      bottom='0%'
      left='50%'
      width='100%'
      height='170%'
      backgroundImage='radial-gradient(closest-side, {colors.blue.800}, transparent 72%)'
      opacity={0.24}
      pointerEvents='none'
      aria-hidden
      filter='blur(46px)'
      translate={'-50%'}
    />
    <Box
      position='absolute'
      bottom='-34%'
      left='50%'
      width='100%'
      height='160%'
      backgroundImage='radial-gradient(closest-side, {colors.purple.500}, transparent 72%)'
      opacity={0.24}
      pointerEvents='none'
      aria-hidden
      filter='blur(46px)'
      translate={'-50%'}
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
        justifyContent={'center'}
        gridGap={{ base: 10, lg: 14 }}
        gridTemplateColumns={{
          base: '1fr',
          lg: 'minmax(0,1fr) minmax(0,440px)'
        }}
      >
        <Box textAlign={{ lgDown: 'center' }}>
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
            coordinate now
          </Heading>
          <Text
            marginTop={5}
            color='whiteAlpha.700'
            fontSize='lg'
            lineHeight='1.5'
          >
            Paste a coordinate, convert it to supported formats, and confirm the
            interpretation on a map. No account needed; parsing runs in your
            browser.
          </Text>
          <Group
            alignItems='stretch'
            flexDirection={{ base: 'column', sm: 'row' }}
            gap={3}
            width={{ base: 'full', sm: 'auto' }}
            marginTop={7}
          >
            <Button
              color='gray.900'
              asChild
              colorPalette={'blue'}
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
            <ExtensionInstallButton
              store={preferredStore}
              label='Install GeoSwap'
              color='white'
              borderColor='whiteAlpha.500'
              _hover={{ background: 'whiteAlpha.100' }}
              rounded='md'
              size='lg'
              variant='outline'
            />
          </Group>
        </Box>
        <LiveGlobe />
      </Grid>

      <SimpleGrid
        gap={9}
        marginTop={20}
        paddingTop={10}
        borderColor='border'
        borderTop='1px solid {colors.blue.900}'
        columns={[1, 1, 2, 5]}
      >
        <GridItem colSpan={{ base: 1, lg: 2 }}>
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
        </GridItem>
        {columns.map((column) => (
          <GridItem key={column.heading}>
            <Text
              marginBottom={3.5}
              color='white'
              fontFamily='mono'
              fontSize='sm'
              fontWeight='bold'
              letterSpacing='0.06em'
              textTransform='uppercase'
            >
              {column.heading}
            </Text>
            <Flex flexDirection='column' gap={2.5}>
              {column.links.map((link) => (
                <Link
                  key={link.label}
                  color='whiteAlpha.700'
                  fontSize='sm'
                  _hover={{ color: 'white', textDecoration: 'none' }}
                  href={link.href}
                  rel={
                    link.href.startsWith('https://') ? 'noreferrer' : undefined
                  }
                  target={
                    link.href.startsWith('https://') ? '_blank' : undefined
                  }
                >
                  {link.label}
                </Link>
              ))}
            </Flex>
          </GridItem>
        ))}
        <GridItem>
          <Text
            marginBottom={3.5}
            color='white'
            fontFamily='mono'
            fontSize='sm'
            fontWeight='bold'
            letterSpacing='0.06em'
            textTransform='uppercase'
          >
            Formats
          </Text>
          {/* One unbreakable item per format, so a name never splits and no
              line starts or ends on a separator. */}
          <Flex
            flexWrap='wrap'
            rowGap={1.5}
            columnGap={3.5}
            color='whiteAlpha.700'
            fontSize='sm'
          >
            {footerFormats.map((format) => (
              <Span key={format} whiteSpace='nowrap'>
                {format}
              </Span>
            ))}
          </Flex>
        </GridItem>
      </SimpleGrid>
      <Flex
        flexWrap='wrap'
        rowGap={1}
        columnGap={5}
        marginTop={9}
        color='whiteAlpha.500'
        fontFamily='mono'
        fontSize='xs'
      >
        <Span whiteSpace='nowrap'>© 2026 GeoSwap</Span>
        <Span whiteSpace='nowrap'>Latitude −90°…90°</Span>
        <Span whiteSpace='nowrap'>Longitude −180°…180°</Span>
      </Flex>
    </Box>
  </Box>
)

export { Footer }
