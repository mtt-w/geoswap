import type { ReactNode } from 'react'
import { surfaceColor } from '@/components/landing/primitives'
import type { BulkOutputFormat } from '@/lib/bulk/constants'
import type { BulkConversionView } from '@/lib/bulk/conversionState'
import {
  Alert,
  Box,
  Button,
  Flex,
  Heading,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  LuArrowRightLeft,
  LuDownload,
  LuRotateCcw,
  LuSlidersHorizontal
} from 'react-icons/lu'

import { scrollShadows } from './scrollShadows'
import type { BulkWorkbenchResults } from './workbenchModel'

const outputLabels: Record<BulkOutputFormat, string> = {
  csv: 'CSV',
  geojson: 'GeoJSON'
}

interface RailActionsProps {
  canConvert: boolean
  /** Below lg the action bar appears only once there is a file to convert. */
  fileLoaded: boolean
  inputCount?: number
  isSubmitting: boolean
  onConvert: () => void
  onDownload: (output: BulkOutputFormat) => void
  outputs: BulkOutputFormat[]
  view: BulkConversionView<BulkWorkbenchResults>
}

// The explicit, server-authorized conversion and its downloads, pinned to the
// rail's foot (and to the viewport's foot below lg, where the rail stacks).
const railHeaderId = 'conversion-settings'

const RailActions = ({
  canConvert,
  fileLoaded,
  inputCount,
  isSubmitting,
  onConvert,
  onDownload,
  outputs,
  view
}: RailActionsProps) => {
  const converting = isSubmitting || view.mode === 'converting'
  // Once converted, downloading is the next step; until then (or once the
  // parameters change) converting is.
  const complete = view.mode === 'complete'

  return (
    <Stack
      position={{ base: 'fixed', lg: 'static' }}
      zIndex='docked'
      bottom={0}
      gap={2.5}
      display={{ base: fileLoaded ? 'flex' : 'none', lg: 'flex' }}
      background={surfaceColor}
      borderTop='1px solid {colors.border}'
      boxShadow={{ base: 'lg', lg: 'none' }}
      insetX={{ base: 0, lg: 'auto' }}
      paddingX={5}
      paddingY={4}
    >
      {view.error ? (
        <Alert.Root size='sm' status='error' variant='subtle'>
          <Alert.Indicator />
          <Alert.Content gap={2}>
            <Alert.Title>Conversion failed</Alert.Title>
            <Alert.Description>{view.error}</Alert.Description>
            <Button
              alignSelf='flex-start'
              colorPalette='gray'
              disabled={!canConvert}
              onClick={onConvert}
              size='xs'
              variant='outline'
            >
              <LuRotateCcw />
              Try again
            </Button>
          </Alert.Content>
        </Alert.Root>
      ) : null}
      <Button
        colorPalette='blue'
        disabled={!canConvert || converting}
        loading={converting}
        loadingText='Converting…'
        onClick={onConvert}
        variant={complete ? 'outline' : 'solid'}
      >
        <LuArrowRightLeft />
        Convert file
      </Button>
      <Flex gap={2}>
        <Button
          hideFrom='lg'
          onClick={() =>
            document
              .getElementById(railHeaderId)
              ?.scrollIntoView({ behavior: 'smooth' })
          }
          size='sm'
          variant='ghost'
        >
          <LuSlidersHorizontal />
          Settings
        </Button>
        {outputs.map((output) => (
          <Button
            key={output}
            flex={1}
            colorPalette='blue'
            disabled={!view.canDownload || !view.results?.downloads[output]}
            onClick={() => onDownload(output)}
            size='sm'
            variant={complete ? 'solid' : 'outline'}
          >
            <LuDownload />
            {outputLabels[output]}
          </Button>
        ))}
      </Flex>
      <Text color='fg.muted' fontSize='xs' textAlign='center'>
        {view.mode === 'complete'
          ? 'Converted. The downloads match the results.'
          : view.parametersChanged
            ? 'Parameters changed. Convert again to refresh the downloads.'
            : inputCount === undefined
              ? 'Upload a file to convert it.'
              : `Converts all ${inputCount.toLocaleString('en-US')} records on GeoSwap's servers.`}
      </Text>
    </Stack>
  )
}

interface SettingsRailProps extends RailActionsProps {
  children: ReactNode
}

// "Conversion settings": a compact title row under the page's header bar,
// scrolling sections, and the actions pinned to the foot.
export const SettingsRail = ({ children, ...actions }: SettingsRailProps) => (
  <>
    <Flex
      alignItems='center'
      flexShrink={0}
      height='11'
      borderBottom='1px solid {colors.border}'
      id={railHeaderId}
      paddingX={5}
      scrollMarginTop='14'
    >
      <Heading as='h2' fontSize='13px' fontWeight='semibold'>
        Conversion settings
      </Heading>
    </Flex>
    {/* The scroll container itself is the flex item, so it can shrink to the
        rail's remaining height without any min-size override. */}
    <Box
      flex={1}
      overflowY={{ lg: 'auto' }}
      paddingBottom={{ base: actions.fileLoaded ? 40 : 0, lg: 0 }}
      css={scrollShadows('y')}
    >
      {children}
    </Box>
    <RailActions {...actions} />
  </>
)
