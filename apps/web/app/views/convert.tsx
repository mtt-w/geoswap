import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo, useState } from 'react'
import { AppShell, convertHref, convertQueryParam } from '@/components/app'
import { readingLocationUrl, useReadingLocations } from '@/components/converter'
import { useMobileScrollLock } from '@/components/maps'
import { Tooltip } from '@/components/ui'
import { appSessionContext } from '@/lib/appUser.server'
import { cloudflareContext } from '@/lib/cloudflare.server'
import { hasTier } from '@/lib/entitlements.server'
import { getCoordinatePreferences } from '@/lib/preferences.server'
import {
  createListCollection,
  IconButton,
  Link,
  Portal,
  Select,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  coordinateFormatOptions,
  effectiveLocationDetail,
  type CoordinateFormat
} from '@geoswap/core'
import {
  convertInput,
  demoPresets,
  FmtTag,
  formatHintFor,
  ReadingsWorkspace
} from '@geoswap/ui/converter'
import { LuSlidersHorizontal } from 'react-icons/lu'
import {
  href,
  Link as RouterLink,
  useSearchParams,
  type ShouldRevalidateFunction
} from 'react-router'

import type { Route } from './+types/convert'

export const meta: Route.MetaFunction = () => [{ title: 'Convert | GeoSwap' }]

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext)
  const { user, userId } = context.get(appSessionContext)
  return {
    user,
    canPickPoint: hasTier(user.tier, 'pro'),
    // Pro location lookups. The API checks the tier again on every request.
    canLocate: hasTier(user.tier, 'pro'),
    canProject: hasTier(user.tier, 'pro'),
    preferences: await getCoordinatePreferences(env, userId)
  }
}

// The loader supplies the session and the user's preferences. Conversion input is read from the URL in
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

// The way to the preferences that shape these results: precision, axis
// order, and which formats show.
const ConversionSettingsLink = () => (
  <Tooltip content='Conversion preferences'>
    <IconButton
      aria-label='Conversion preferences'
      asChild
      rounded='md'
      size='xs'
      variant='ghost'
    >
      <RouterLink to={href('/app/preferences')}>
        <LuSlidersHorizontal />
      </RouterLink>
    </IconButton>
  </Tooltip>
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
  const { preferences } = loaderData
  // Kept until the input, format or preferences change. A new result
  // resets the selected reading and refits the map, so re-renders that change
  // nothing here (a location lookup finishing) must not make one: it would
  // cut short the map's flight to a picked point.
  const result = useMemo(
    () => convertInput(input, format, preferences),
    [format, input, preferences]
  )
  // Every reading shows its country (Low). Pro accounts on City (Medium)
  // also look up the place; free accounts see the Pro badge instead.
  const looksUpPlaces =
    effectiveLocationDetail(preferences.locationDetail, {
      pro: loaderData.canLocate
    }) === 'medium'
  const locations = useReadingLocations(
    result.readings,
    looksUpPlaces ? readingLocationUrl : undefined
  )
  // Below lg the page scrolls past the map, so the map takes two fingers.
  const scrollLock = useMobileScrollLock()

  return (
    <AppShell
      actions={
        <>
          {input ? (
            <FormatSelect
              value={format}
              onChange={(next) => setChoice({ input, format: next })}
            />
          ) : null}
          <ConversionSettingsLink />
        </>
      }
      description='Enter a coordinate in the bar above. GeoSwap detects the format, checks both axis orders, and converts it to every system.'
      fill
      title='Convert'
      user={loaderData.user}
    >
      <ReadingsWorkspace
        animateRail
        fillsPage
        height={{ base: '420px', md: '520px', lg: 'full' }}
        locations={locations}
        locationUpsell={!loaderData.canLocate}
        placeholder={<Examples canPickPoint={loaderData.canPickPoint} />}
        preferences={preferences}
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
        showProjections={loaderData.canProject}
      />
    </AppShell>
  )
}
