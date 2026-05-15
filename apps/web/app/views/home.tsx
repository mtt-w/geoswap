import { parseUniversal } from '@geoswap/core'
import { PageWrapper } from '@/components/layout'
import { Badge, Box, Heading, SimpleGrid, Stack, Text } from '@chakra-ui/react'

import type { Route } from './+types/home'

export function meta({}: Route.MetaArgs) {
  return [
    { title: 'GeoSwap' },
    {
      name: 'description',
      content: 'Validate, visualize, and convert coordinates.'
    }
  ]
}

export function loader() {
  const sample = parseUniversal('40.446, -79.982')

  return {
    parserReady: !('error' in sample)
  }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <PageWrapper alignItems='flex-start' maxWidth='840px' marginX='auto'>
      <Stack gap={5}>
        <Badge colorPalette='blue' variant='subtle' width='fit-content'>
          GeoSwap Web
        </Badge>
        <Heading as='h1' size='4xl' lineHeight='1'>
          Coordinate tools for the browser
        </Heading>
        <Text color='fg.muted' fontSize='lg' maxWidth='640px'>
          The web app shell is ready for auth, history sync, resource routes,
          and Pro bulk workflows.
        </Text>
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3} width='100%'>
          <StatusItem
            label='Shared parser'
            value={loaderData.parserReady ? 'Ready' : 'Unavailable'}
          />
          <StatusItem label='Runtime target' value='Cloudflare Workers' />
        </SimpleGrid>
      </Stack>
    </PageWrapper>
  )
}

const StatusItem = ({ label, value }: { label: string; value: string }) => {
  return (
    <Box border='1px solid' borderColor='border' borderRadius='sm' padding={4}>
      <Text color='fg.muted' fontSize='sm'>
        {label}
      </Text>
      <Text fontWeight='bold' marginTop={1}>
        {value}
      </Text>
    </Box>
  )
}
