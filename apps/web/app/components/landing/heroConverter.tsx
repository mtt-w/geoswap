import { useMemo, useState } from 'react'
import { useLocalPreferences } from '@/lib/localPreferences'
import {
  Box,
  Button,
  createListCollection,
  Flex,
  Icon,
  Input,
  InputGroup,
  Portal,
  Select,
  Text
} from '@chakra-ui/react'
import { coordinateFormatOptions, type CoordinateFormat } from '@geoswap/core'
import {
  convertInput,
  defaultHeroSample,
  FmtTag,
  formatHintFor,
  heroSamples,
  isUnchangedSubmission,
  readingsErrorId,
  ReadingsWorkspace
} from '@geoswap/ui/converter'
import { LuSearch } from 'react-icons/lu'

const inputId = 'hero-coordinate-input'
const formatOptions = createListCollection({ items: coordinateFormatOptions })

const ConverterToolbar = ({
  initialFormat,
  initialInput,
  submittedInput,
  hasError,
  onConvert,
  onUnchangedSubmit
}: {
  initialFormat?: CoordinateFormat
  // Already converted when the toolbar mounts: the default sample, a ?q=
  // coordinate, or a point picked on the map.
  initialInput: string
  submittedInput: string
  hasError: boolean
  onConvert: (input: string, format: CoordinateFormat) => void
  onUnchangedSubmit?: (input: string) => void
}) => {
  const [input, setInput] = useState(initialInput)
  const [format, setFormat] = useState(
    () => initialFormat ?? formatHintFor(initialInput)
  )
  const [submitted, setSubmitted] = useState({ input, format })
  const invalid = hasError && input.trim() === submittedInput

  const convert = (value: string, valueFormat: CoordinateFormat) => {
    const next = { input: value, format: valueFormat }
    if (isUnchangedSubmission(submitted, next)) {
      onUnchangedSubmit?.(value)
      return
    }
    setSubmitted(next)
    onConvert(value, valueFormat)
  }

  return (
    <Flex
      as='form'
      alignItems='center'
      flexWrap='wrap'
      gap={{ base: 2, md: 3 }}
      padding={3}
      background={{ base: 'bg.subtle', _dark: 'gray.900' }}
      borderColor='border'
      borderBottomWidth={1}
      onSubmit={(event) => {
        event.preventDefault()
        convert(input, format)
      }}
    >
      <Flex
        alignItems='center'
        flexWrap={{ base: 'wrap', sm: 'nowrap' }}
        flex='1 1 360px'
        gap={1.5}
        padding={1}
        background='bg.page'
        borderWidth={1}
        borderColor='border.emphasized'
        _focusWithin={{ borderColor: 'blue.solid' }}
        rounded='md'
      >
        <InputGroup
          flex={{ base: '1 1 100%', sm: '1 1 160px' }}
          startElement={
            <Icon boxSize={4} color='fg.muted' aria-hidden>
              <LuSearch />
            </Icon>
          }
        >
          <Input
            fontFamily='mono'
            border={0}
            aria-describedby={invalid ? readingsErrorId : undefined}
            aria-invalid={invalid || undefined}
            aria-label='Coordinate input'
            autoComplete='off'
            focusRing='none'
            id={inputId}
            onChange={(event) => {
              setInput(event.target.value)
              setFormat(formatHintFor(event.target.value))
            }}
            placeholder='Paste coordinates'
            size='sm'
            spellCheck={false}
            value={input}
          />
        </InputGroup>
        {/* Below sm the input takes the first row and the select stretches
            beside Convert on the second, as on /convert. */}
        <Select.Root
          flex={{ base: 1, sm: 'none' }}
          width={{ sm: '10rem' }}
          collection={formatOptions}
          onValueChange={(event) =>
            setFormat(event.value[0] as CoordinateFormat)
          }
          positioning={{ placement: 'bottom-end' }}
          size='xs'
          value={format === 'Unknown' ? [] : [format]}
        >
          <Select.Control>
            <Select.Trigger
              borderColor='border.emphasized'
              aria-label='Coordinate format'
              rounded='sm'
            >
              <Select.ValueText fontFamily='mono' placeholder='Auto detect' />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Select.Positioner>
              <Select.Content>
                {formatOptions.items.map((option) => (
                  <Select.Item key={option.value} item={option}>
                    {option.label}
                    <Select.ItemIndicator />
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Positioner>
          </Portal>
        </Select.Root>
        <Button
          layerStyle='raised'
          colorPalette='blue'
          disabled={!input.trim()}
          rounded='sm'
          size='xs'
          type='submit'
        >
          Convert
        </Button>
      </Flex>
      {/* Always one row; scrolls sideways when the chips don't fit. */}
      <Flex alignItems='center' gap={2} overflowX='auto' scrollbar='hidden'>
        <Text
          flexShrink={0}
          color='fg.muted'
          fontSize='xs'
          fontWeight='semibold'
        >
          Try an example
        </Text>
        {heroSamples.map(({ tab, raw }) => (
          <Button
            key={tab}
            flexShrink={0}
            fontFamily='mono'
            aria-label={`Use ${tab} example ${raw}`}
            onClick={() => {
              const hint = formatHintFor(raw)
              setInput(raw)
              setFormat(hint)
              convert(raw, hint)
            }}
            rounded='full'
            size='2xs'
            type='button'
            variant='outline'
          >
            <FmtTag textTransform='uppercase'>{tab}</FmtTag>
            {raw}
          </Button>
        ))}
      </Flex>
    </Flex>
  )
}

// The converter on the homepage and /convert. Each reading shows its
// country, sea or ocean, worked out on the device. A point picked on the map
// converts at once. `flowsInPage` (on /convert) lets the conversions run on in
// the page below lg rather than scrolling in a box inside it.
const HeroConverter = ({
  flowsInPage = false,
  initialInput,
  onInputChange
}: {
  flowsInPage?: boolean
  initialInput?: string
  onInputChange?: (input: string) => void
}) => {
  const { preferences } = useLocalPreferences()
  const isControlled = onInputChange !== undefined
  const urlInput = initialInput?.trim() || defaultHeroSample.raw
  const [localSubmitted, setLocalSubmitted] = useState<{
    input: string
    format?: CoordinateFormat
  }>({ input: urlInput })
  const [formatChoice, setFormatChoice] = useState<{
    input: string
    format?: CoordinateFormat
  }>({ input: urlInput })
  const activeInput = isControlled ? urlInput : localSubmitted.input
  const activeFormat = isControlled
    ? formatChoice.input === activeInput
      ? formatChoice.format
      : undefined
    : localSubmitted.format
  const result = useMemo(
    () => convertInput(activeInput, activeFormat, preferences),
    [activeInput, activeFormat, preferences]
  )
  // Bumped on every conversion, so the workspace resets even when the same
  // input is converted again.
  const [conversion, setConversion] = useState(0)
  // The last point picked on the map. Each pick remounts the workspace
  // toolbar with it as the input; the map stays, so it isn't reloaded.
  const [picked, setPicked] = useState({ count: 0, input: '' })

  return (
    <Box
      as='section'
      // Clip rather than hidden, which would stop the conversions' header
      // sticking to the page's scroll.
      overflow='clip'
      background='bg.page'
      borderWidth={1}
      borderColor='border'
      aria-label='Live converter'
      id='converter'
      rounded='lg'
      scrollMarginTop='80px'
    >
      <ConverterToolbar
        key={
          isControlled
            ? `url-${activeInput}-pick-${picked.count}`
            : `pick-${picked.count}`
        }
        initialFormat={activeFormat}
        initialInput={isControlled ? activeInput : picked.input || activeInput}
        hasError={!result.readings.length}
        submittedInput={result.input}
        onConvert={(value, format) => {
          if (isControlled) {
            const trimmed = value.trim()
            setFormatChoice({ input: trimmed, format })
            setConversion((count) => count + 1)
            onInputChange(trimmed)
          } else {
            setLocalSubmitted({ input: value, format })
            setConversion((count) => count + 1)
          }
        }}
        onUnchangedSubmit={(value) => onInputChange?.(value)}
      />
      <ReadingsWorkspace
        key={conversion}
        height={{ base: '420px', md: '500px', lg: '620px' }}
        onPickPoint={(coordinate) => {
          if (isControlled) {
            setFormatChoice({ input: coordinate.trim(), format: undefined })
            setPicked((current) => ({
              count: current.count + 1,
              input: coordinate
            }))
            onInputChange(coordinate)
          } else {
            setLocalSubmitted({ input: coordinate })
            setPicked((current) => ({
              count: current.count + 1,
              input: coordinate
            }))
          }
        }}
        preferences={preferences}
        // The landing nav's height, with its border.
        railStickyTop={flowsInPage ? '65px' : undefined}
        result={result}
      />
    </Box>
  )
}

export { HeroConverter }
