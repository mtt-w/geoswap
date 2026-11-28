import { lazy, Suspense, useRef, useState } from 'react'
import {
  defaultHeroSample,
  formatHintFor,
  heroSamples,
  readingsFor,
  readingsNote,
  submitHeroInput,
  type HeroReading
} from '@/components/landing/heroConverterState'
import { pageColor, primaryButtonStyle } from '@/components/landing/primitives'
import { useColorMode } from '@/components/ui'
import {
  Box,
  Button,
  chakra,
  ClientOnly,
  Clipboard,
  createListCollection,
  Flex,
  Icon,
  Input,
  InputGroup,
  Portal,
  Select,
  Skeleton,
  Span,
  Text
} from '@chakra-ui/react'
import {
  buildConversionRows,
  coordinateFormatOptions,
  type CoordinateFormat
} from '@geoswap/core'
import { MapAttributionInfoTip } from '@geoswap/ui'
import { LuSearch } from 'react-icons/lu'

const ReadingsMap = lazy(() => import('@/components/landing/readingsMap'))
const inputId = 'hero-coordinate-input'
const errorId = 'hero-coordinate-error'
const formatOptions = createListCollection({ items: coordinateFormatOptions })

const convertInput = (input: string, format?: CoordinateFormat) => {
  const submission = submitHeroInput(input, format)
  return {
    input: input.trim(),
    readings: readingsFor(submission),
    note: readingsNote(submission)
  }
}

const ConverterToolbar = ({
  submittedInput,
  hasError,
  onConvert
}: {
  submittedInput: string
  hasError: boolean
  onConvert: (input: string, format: CoordinateFormat) => void
}) => {
  const [input, setInput] = useState(defaultHeroSample.raw)
  const [format, setFormat] = useState(() => formatHintFor(input))
  const invalid = hasError && input.trim() === submittedInput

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
        onConvert(input, format)
      }}
    >
      <Flex
        alignItems='center'
        flexWrap={{ base: 'wrap', sm: 'nowrap' }}
        flex='1 1 360px'
        gap={1.5}
        padding={1}
        background={pageColor}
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
            aria-describedby={invalid ? errorId : undefined}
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
        <Select.Root
          flexShrink={0}
          width='10rem'
          marginStart={{ base: 2, sm: 0 }}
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
          marginStart={{ base: 'auto', sm: 0 }}
          colorPalette='blue'
          css={primaryButtonStyle}
          disabled={!input.trim()}
          rounded='sm'
          size='xs'
          type='submit'
        >
          Convert
        </Button>
      </Flex>
      <Flex flexWrap='wrap' gap={1.5} aria-label='Samples' role='group'>
        {heroSamples.map(({ tab, raw }) => {
          const active = input === raw && submittedInput === raw
          return (
            <Button
              key={tab}
              color={active ? 'bg' : 'fg.muted'}
              background={active ? 'fg' : undefined}
              borderColor={active ? 'fg' : 'border.emphasized'}
              _hover={{ background: active ? 'fg/85' : 'bg.muted' }}
              aria-pressed={active}
              onClick={() => {
                const hint = formatHintFor(raw)
                setInput(raw)
                setFormat(hint)
                onConvert(raw, hint)
              }}
              paddingX={{ base: 2, sm: 3 }}
              rounded='sm'
              size='xs'
              type='button'
              variant={active ? 'solid' : 'outline'}
            >
              {tab}
            </Button>
          )
        })}
      </Flex>
    </Flex>
  )
}

const ReadingDot = ({
  color,
  marginTop
}: {
  color: HeroReading['color']
  marginTop?: number
}) => (
  <Span
    flexShrink={0}
    boxSize={2.5}
    marginTop={marginTop}
    background={`${color}.solid`}
    aria-hidden
    rounded='full'
  />
)

const ConversionsRail = ({ reading }: { reading: HeroReading }) => (
  <Box
    as='aside'
    flexShrink={0}
    overflowY='auto'
    width={{ lg: '340px' }}
    maxHeight='620px'
    aria-label='Conversions'
    tabIndex={0}
  >
    <Box
      position='sticky'
      zIndex={1}
      top={0}
      background={{ base: 'bg.subtle', _dark: 'gray.900' }}
      borderColor='border'
      borderBottomWidth={1}
      paddingX={4}
      paddingY={3.5}
    >
      <Flex
        alignItems='center'
        gap={2}
        color='fg.muted'
        fontFamily='mono'
        fontSize='xs'
        letterSpacing='0.06em'
        textTransform='uppercase'
      >
        <ReadingDot color={reading.color} />
        Reading {reading.letter} · {reading.order}
      </Flex>
      <Text marginTop={1} fontWeight='medium'>
        {reading.place}
      </Text>
    </Box>
    {buildConversionRows(reading.output).map((row) => (
      <Flex
        key={row.abbr}
        alignItems='center'
        gap={3}
        borderColor='border.muted'
        borderBottomWidth={1}
        paddingX={4}
        paddingY={2.5}
      >
        <Text
          flex='none'
          width='11'
          color='fg.muted'
          fontFamily='mono'
          fontSize='xs'
        >
          {row.abbr}
        </Text>
        <Box flex={1}>
          <Text color='fg.muted' fontSize='xs'>
            {row.label}
          </Text>
          <Text fontFamily='mono' fontSize='xs' overflowWrap='anywhere'>
            {row.value}
          </Text>
        </Box>
        <Clipboard.Root value={row.value}>
          <Clipboard.Trigger asChild>
            <Button
              flexShrink={0}
              height={7}
              color='fg.muted'
              borderColor='border.emphasized'
              aria-label={`Copy ${row.label}`}
              rounded='sm'
              size='2xs'
              variant='outline'
            >
              <Clipboard.Indicator copied='Copied'>Copy</Clipboard.Indicator>
            </Button>
          </Clipboard.Trigger>
        </Clipboard.Root>
      </Flex>
    ))}
  </Box>
)

const HeroConverter = () => {
  const [result, setResult] = useState(() =>
    convertInput(defaultHeroSample.raw)
  )
  const [selected, setSelected] = useState(0)
  const cardRef = useRef<HTMLDivElement>(null)
  const { colorMode } = useColorMode()
  const { readings, note } = result
  const activeReading = readings[selected]
  const ambiguous = readings.length === 2
  const fallback = <Skeleton position='absolute' inset={0} />

  return (
    <Box
      as='section'
      overflow='hidden'
      background={pageColor}
      borderWidth={1}
      borderColor='border'
      aria-label='Live converter'
      id='converter'
      rounded='lg'
      scrollMarginTop='80px'
    >
      <ConverterToolbar
        hasError={!readings.length}
        submittedInput={result.input}
        onConvert={(value, format) => {
          setResult(convertInput(value, format))
          setSelected(0)
        }}
      />
      <Flex flexDirection={{ base: 'column', lg: 'row' }}>
        <Box
          position='relative'
          flex='1 1 auto'
          overflow='hidden'
          height={{ base: '420px', md: '500px', lg: '620px' }}
          background='bg.subtle'
          borderColor='border'
          borderRightWidth={{ lg: activeReading ? 1 : 0 }}
          borderBottomWidth={{ base: activeReading ? 1 : 0, lg: 0 }}
        >
          <Box
            ref={cardRef}
            position='absolute'
            zIndex={3}
            top={{ base: 3, md: 4 }}
            left={{ base: 3, md: 4 }}
            overflow='hidden'
            width='300px'
            maxWidth='calc(100% - 68px)'
            background='bg.panel'
            borderWidth={1}
            borderColor='border.emphasized'
            rounded='lg'
          >
            <Flex
              alignItems='center'
              justifyContent='space-between'
              gap={2}
              fontSize='sm'
              fontWeight='medium'
              borderColor='border.muted'
              borderBottomWidth={1}
              paddingX={3}
              paddingY={2.5}
            >
              {ambiguous
                ? '2 valid readings'
                : activeReading
                  ? '1 reading'
                  : 'No readings'}
              <Span
                color={
                  ambiguous ? 'lime.fg' : activeReading ? 'green.fg' : 'red.fg'
                }
                fontFamily='mono'
                fontSize='xs'
                letterSpacing='0.04em'
              >
                {ambiguous ? 'AMBIGUOUS' : activeReading ? 'VALID' : 'INVALID'}
              </Span>
            </Flex>
            {readings.map((reading, index) => (
              <chakra.button
                key={reading.letter}
                alignItems='flex-start'
                display='flex'
                gap={2.5}
                width='full'
                textAlign='start'
                background={
                  selected === index ? `${reading.color}.solid/14` : undefined
                }
                borderBottomWidth={1}
                borderColor='border.muted'
                cursor='pointer'
                _hover={{ background: `${reading.color}.solid/20` }}
                aria-pressed={index === selected}
                focusRing='inside'
                onClick={() => setSelected(index)}
                paddingX={3}
                paddingY={2}
                type='button'
              >
                <ReadingDot color={reading.color} marginTop={1.5} />
                <Span
                  gap={0.5}
                  display='grid'
                  fontSize='sm'
                  fontWeight='medium'
                >
                  {reading.place}
                  <Span
                    color='fg.muted'
                    fontFamily='mono'
                    fontSize='xs'
                    fontWeight='normal'
                  >
                    {reading.letter} · {reading.order} · {reading.coordinate}
                  </Span>
                </Span>
              </chakra.button>
            ))}
            {/* On small screens the footnote would bury the map, so only an
                error message keeps it there. */}
            <Text
              color='fg.muted'
              fontSize='xs'
              hideBelow={activeReading ? 'md' : undefined}
              id={activeReading ? undefined : errorId}
              paddingX={3}
              paddingY={2.5}
              role={activeReading ? undefined : 'alert'}
            >
              {note}
            </Text>
          </Box>
          <ClientOnly fallback={fallback}>
            <Suspense fallback={fallback}>
              <ReadingsMap
                cardRef={cardRef}
                colorMode={colorMode}
                readings={readings}
                selected={selected}
                onSelect={setSelected}
              />
            </Suspense>
          </ClientOnly>
          <Text
            position='absolute'
            bottom={2}
            left={3}
            color='fg.muted'
            fontFamily='mono'
            fontSize='2xs'
            background='bg.panel'
            pointerEvents='none'
            paddingX={1.5}
            paddingY={0.5}
            rounded='sm'
          >
            WGS 84 · EPSG:4326
          </Text>
          <MapAttributionInfoTip />
        </Box>
        {activeReading ? (
          <ConversionsRail
            key={`${result.input}:${activeReading.letter}`}
            reading={activeReading}
          />
        ) : null}
      </Flex>
    </Box>
  )
}

export { HeroConverter }
