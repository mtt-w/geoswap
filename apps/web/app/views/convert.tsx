import 'maplibre-gl/dist/maplibre-gl.css'

import { useState } from 'react'
import { AppShell } from '@/components/app'
import { ConverterPanel } from '@/components/converter'
import { demoPresets, FmtTag } from '@/components/landing'
import { requireAppUser } from '@/lib/appUser.server'
import { Button, Flex, Text } from '@chakra-ui/react'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/convert'

export const meta: MetaFunction = () => [{ title: 'Convert — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  return { user: await requireAppUser(request, context.cloudflare.env) }
}

export default function Convert({ loaderData }: Route.ComponentProps) {
  // Picking an example remounts the panel with that input, unsubmitted.
  const [example, setExample] = useState({ value: '', version: 0 })

  return (
    <AppShell
      description='Paste any coordinate. GeoSwap detects the format, checks both axis orders, and converts it to every system.'
      title='Convert'
      user={loaderData.user}
    >
      <ConverterPanel
        key={example.version}
        autoFocus
        autoSubmit={false}
        input={example.value}
      >
        {/* One swipeable row on phones; wraps once there is room. */}
        <Flex
          alignItems='center'
          flexWrap={{ base: 'nowrap', md: 'wrap' }}
          gap={2}
          overflowX={{ base: 'auto', md: 'visible' }}
          paddingTop={1}
          scrollbar='hidden'
        >
          <Text
            flexShrink={0}
            color='fg.muted'
            fontSize='xs'
            fontWeight='semibold'
          >
            Try an example
          </Text>
          {demoPresets.map((preset) => (
            <Button
              key={preset.tab}
              flexShrink={0}
              fontFamily='mono'
              aria-label={`Use ${preset.tab} example ${preset.raw}`}
              onClick={() =>
                setExample((current) => ({
                  value: preset.raw,
                  version: current.version + 1
                }))
              }
              rounded='full'
              size='2xs'
              variant='outline'
            >
              <FmtTag textTransform='uppercase'>{preset.tab}</FmtTag>
              {preset.raw}
            </Button>
          ))}
        </Flex>
      </ConverterPanel>
    </AppShell>
  )
}
