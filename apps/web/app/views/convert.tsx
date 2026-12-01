import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo, useState } from 'react'
import { AppShell, convertHref, convertQueryParam } from '@/components/app'
import { demoPresets, FmtTag } from '@/components/landing'
import {
  convertInput,
  ReadingsWorkspace
} from '@/components/landing/heroConverter'
import { formatHintFor } from '@/components/landing/heroConverterState'
import { useMobileScrollLock } from '@/components/maps'
import { requireAppUser } from '@/lib/appUser.server'
import { hasTier } from '@/lib/entitlements.server'
import {
  createListCollection,
  Link,
  Portal,
  Select,
  Stack,
  Text
} from '@chakra-ui/react'
import { coordinateFormatOptions, type CoordinateFormat } from '@geoswap/core'
import {
  Link as RouterLink,
  useSearchParams,
  type MetaFunction,
  type ShouldRevalidateFunction
} from 'react-router'

import type { Route } from './+types/convert'

export const meta: MetaFunction = () => [{ title: 'Convert — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  const user = await requireAppUser(request, context.cloudflare.env)
  return { user, canPickPoint: hasTier(user.tier, 'pro') }
}

// The loader supplies the session. Conversion input is read from the URL in
// the component, so changing it on this page needs no loader round trip.
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate
}) =>
  !formMethod &&
  currentUrl.pathname === nextUrl.pathname &&
  currentUrl.searchParams.get(convertQueryParam) !==
    nextUrl.searchParams.get(convertQueryParam)
    ? false
    : defaultShouldRevalidate

const formatOptions = createListCollection({ items: coordinateFormatOptions })

// Re-reads the same input as a chosen format. Auto-detect is the starting
// point; a choice that doesn't fit falls back to the detected format, and the
// readings card says so.
const FormatSelect = ({
  value,
  onChange
}: {
  value: CoordinateFormat
  onChange: (format: CoordinateFormat) => void
}) => (
  <Select.Root
    alignItems='center'
    flexDirection='row'
    gap={2}
    width='auto'
    collection={formatOptions}
    onValueChange={(event) => onChange(event.value[0] as CoordinateFormat)}
    positioning={{ placement: 'bottom-end' }}
    size='xs'
    value={value === 'Unknown' ? [] : [value]}
  >
    <Select.Label color='fg.muted' fontSize='xs' fontWeight='normal'>
      Format
    </Select.Label>
    <Select.Control width='11rem'>
      <Select.Trigger rounded='md'>
        <Select.ValueText fontFamily='mono' placeholder='Auto-detect' />
      </Select.Trigger>
      <Select.IndicatorGroup>
        <Select.Indicator />
      </Select.IndicatorGroup>
    </Select.Control>
    <Portal>
      <Select.Positioner>
        <Select.Content>
          {formatOptions.items.map((format) => (
            <Select.Item item={format} key={format.value}>
              {format.label}
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Portal>
  </Select.Root>
)

// The readings card before anything is converted: where to type, and the
// homepage examples as links that fill the top bar.
const Examples = ({ canPickPoint }: { canPickPoint: boolean }) => (
  <Stack gap={3} padding={3}>
    <Stack gap={1}>
      <Text fontSize='sm' fontWeight='medium'>
        Convert a coordinate
      </Text>
      <Text color='fg.muted' fontSize='xs'>
        {canPickPoint
          ? 'Enter a coordinate, try an example, or use the pin button on the map.'
          : 'Enter a coordinate above or try an example. Press / to jump to the input.'}
      </Text>
    </Stack>
    <Stack gap={1.5}>
      {demoPresets.map((preset) => (
        <Link
          key={preset.tab}
          alignItems='center'
          gap={2}
          display='flex'
          fontFamily='mono'
          fontSize='xs'
          _hover={{ textDecoration: 'none', color: 'blue.fg' }}
          asChild
        >
          <RouterLink
            aria-label={`Convert the ${preset.tab} example ${preset.raw}`}
            to={convertHref(preset.raw)}
          >
            <FmtTag flexShrink={0} textTransform='uppercase'>
              {preset.tab}
            </FmtTag>
            {preset.raw}
          </RouterLink>
        </Link>
      ))}
    </Stack>
  </Stack>
)

// The homepage converter, filling the page panel. The coordinate comes from
// the top bar (?q=), so a conversion is a link: it survives a reload and the
// back button steps through past inputs.
export default function Convert({ loaderData }: Route.ComponentProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const input = searchParams.get(convertQueryParam)?.trim() ?? ''
  // The select shows the detected format, as on the homepage. A chosen
  // format belongs to the input it was chosen for; a new input starts from
  // its detected format again.
  const [choice, setChoice] = useState<{
    input: string
    format: CoordinateFormat
  }>({ input, format: formatHintFor(input) })
  const format = choice.input === input ? choice.format : formatHintFor(input)
  const result = useMemo(() => convertInput(input, format), [input, format])
  // Below lg the page scrolls past the map, so the map takes two fingers.
  const scrollLock = useMobileScrollLock()

  return (
    <AppShell
      actions={
        input ? (
          <FormatSelect
            value={format}
            onChange={(next) => setChoice({ input, format: next })}
          />
        ) : null
      }
      description='Enter a coordinate in the bar above. GeoSwap detects the format, checks both axis orders, and converts it to every system.'
      fill
      title='Convert'
      user={loaderData.user}
    >
      <ReadingsWorkspace
        fillsPage
        height={{ base: '420px', md: '520px', lg: 'full' }}
        placeholder={<Examples canPickPoint={loaderData.canPickPoint} />}
        onPickPoint={
          loaderData.canPickPoint
            ? (coordinate) =>
                setSearchParams(
                  (params) => {
                    const next = new URLSearchParams(params)
                    next.set(convertQueryParam, coordinate)
                    return next
                  },
                  { preventScrollReset: true }
                )
            : undefined
        }
        result={result}
        scrollLock={scrollLock}
      />
    </AppShell>
  )
}
