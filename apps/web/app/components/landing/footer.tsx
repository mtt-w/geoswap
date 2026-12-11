import { DitherBackdrop } from '@/components/landing/ditherBackdrop'
import {
  extensionStores,
  type ExtensionStore
} from '@/components/landing/extensionStore'
import { LiveGlobe } from '@/components/landing/liveGlobe'
import { Logo } from '@/components/ui'
import { Box, Flex, Link, Text } from '@chakra-ui/react'

// Privacy and Terms aren't published yet, so they render as plain text rather
// than links. In-page links start with / so they also work from the other
// public pages, which share this footer.
const Footer = ({
  authEnabled,
  preferredStore
}: {
  authEnabled: boolean
  preferredStore: ExtensionStore
}) => {
  const columns = [
    {
      heading: 'Product',
      links: [
        { label: 'Converter', href: '/convert' },
        { label: 'Bulk conversion', href: '/bulk' },
        {
          label: 'Browser extension',
          href: extensionStores[preferredStore].url
        },
        // The pricing section only renders while auth is on.
        ...(authEnabled ? [{ label: 'Pricing', href: '/#pricing' }] : []),
        { label: 'Changelog', href: '/changelog' }
      ]
    },
    {
      heading: 'Reference',
      links: [
        { label: 'Formats', href: '/#formats' },
        { label: 'Privacy (coming soon)' },
        { label: 'Terms (coming soon)' }
      ]
    }
  ]

  return (
    <Box
      as='footer'
      position='relative'
      overflow='hidden'
      background='bg.page'
      borderColor='border'
      borderTopWidth='1px'
    >
      <DitherBackdrop />
      <Flex
        position='relative'
        alignItems='center'
        justifyContent='space-between'
        flexWrap='wrap'
        gap={12}
        maxWidth='1280px'
        paddingTop={16}
        paddingBottom={{ base: 0, lg: 16 }}
        color='fg.muted'
        fontSize='sm'
        marginX='auto'
        paddingX={6}
      >
        <Flex
          flexDirection='column'
          flex={{ base: '1 1 100%', lg: '1 1 360px' }}
          gap={10}
        >
          <Flex flexDirection='column' gap={2.5} maxWidth='320px' color={'fg'}>
            <Logo
              alignSelf='flex-start'
              height='18px'
              width='141px'
              role='img'
              aria-label='GeoSwap'
            />
            <Text lineHeight='1.5'>
              Coordinate conversion with the ambiguity shown, not hidden.
            </Text>
          </Flex>
          <Flex flexWrap='wrap' gap={12}>
            {columns.map((column) => (
              <Flex key={column.heading} flexDirection='column' gap={2}>
                <Text color='fg' fontWeight='medium'>
                  {column.heading}
                </Text>
                {column.links.map((link) =>
                  link.href ? (
                    <Link
                      key={link.label}
                      color='fg.muted'
                      _hover={{ color: 'fg', textDecoration: 'none' }}
                      href={link.href}
                      rel={
                        link.href.startsWith('https://')
                          ? 'noreferrer'
                          : undefined
                      }
                      target={
                        link.href.startsWith('https://') ? '_blank' : undefined
                      }
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <Text key={link.label}>{link.label}</Text>
                  )
                )}
              </Flex>
            ))}
          </Flex>
          <Text color='fg.subtle' fontFamily='mono' fontSize='xs'>
            © 2026 GeoSwap · Latitude −90° – 90° · Longitude −180° – 180°
          </Text>
        </Flex>
        {/* Stacked below the links, the globe sinks halfway under the footer's
            bottom edge. Its width is min(520px, 100%), so half of that up. */}
        <LiveGlobe
          marginBottom={{ base: 'calc(min(520px, 100%) / -2)', lg: 0 }}
        />
      </Flex>
    </Box>
  )
}

export { Footer }
