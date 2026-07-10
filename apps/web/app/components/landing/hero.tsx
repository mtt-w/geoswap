import { useState } from 'react'
import { ConverterPanel } from '@/components/converter'
import {
  Badge,
  Box,
  Button,
  Flex,
  Group,
  Heading,
  Icon,
  Text,
  VStack
} from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import {
  LuArrowRight,
  LuChrome,
  LuRepeat,
  LuScanSearch,
  LuScanText
} from 'react-icons/lu'

import { formatExamples, heroStats } from './data'
import { FmtTag, GradientText, raisedColor } from './primitives'

// Half the duplicated track plus half the card gap, per the design.
const marqueeScroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(calc(-50% - 7px)); }
`

const StatsRow = () => (
  <Flex justifyContent='center' flexWrap='wrap' rowGap={8} marginTop={14}>
    {heroStats.map(([value, label], index) => (
      <Box
        key={label}
        borderColor='border'
        borderLeft={index === 0 ? 'none' : '1px solid'}
        paddingX={{ base: 5, md: 8 }}
      >
        <Text
          fontFamily={'mono'}
          fontSize={{ base: '3xl', md: '4xl' }}
          fontWeight='bold'
          lineHeight='1'
        >
          <GradientText>{value}</GradientText>
        </Text>
        <Text marginTop={2} color='fg.muted' fontSize='xs'>
          {label}
        </Text>
      </Box>
    ))}
  </Flex>
)

// Infinite scrolling marquee — one point, every notation. The card set is
// duplicated for a seamless loop; pauses on hover and collapses to a static
// wrap when the user prefers reduced motion.
const FormatMarqueeCard = ({
  format,
  duplicate,
  onSelect
}: {
  format: (typeof formatExamples)[number]
  duplicate?: boolean
  onSelect: (value: string) => void
}) => (
  <Box
    flex='none'
    minWidth='232px'
    textAlign='left'
    background={raisedColor}
    border='1px solid'
    borderColor='border'
    boxShadow='xs'
    _hover={{ borderColor: 'blue.solid' }}
    transition='border-color 160ms ease'
    aria-hidden={duplicate || undefined}
    backdropFilter={'blur(10px)'}
    onClick={(event) => {
      const selection = event.currentTarget.ownerDocument
        .getSelection()
        ?.toString()
        .trim()
      if (selection) return
      onSelect(format.inputValue ?? format.value)
    }}
    paddingX={5}
    paddingY={4}
    rounded='lg'
  >
    <Flex alignItems='center' gap={2} marginBottom={2.5}>
      <FmtTag textTransform='uppercase'>{format.abbr}</FmtTag>
      <Text color='fg.subtle' fontSize='xs' fontWeight='semibold'>
        {format.name}
      </Text>
    </Flex>
    <Text
      fontFamily='mono'
      fontSize='sm'
      fontWeight='semibold'
      whiteSpace='nowrap'
    >
      {format.value}
    </Text>
  </Box>
)

const FormatMarquee = ({ onSelect }: { onSelect: (value: string) => void }) => (
  <Box
    position='relative'
    overflow='hidden'
    width='100vw'
    _motionReduce={{ maskImage: 'none', width: 'auto', marginInline: 0 }}
    css={{
      '&:hover [data-marquee-track]': { animationPlayState: 'paused' }
    }}
    marginInline='calc(50% - 50vw)'
    maskImage='linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)'
    paddingY={1.5}
  >
    <Flex
      gap={3.5}
      width='max-content'
      animation={`${marqueeScroll} 56s linear infinite`}
      _motionReduce={{
        animation: 'none',
        flexWrap: 'wrap',
        width: 'full',
        justifyContent: 'center',
        '& [aria-hidden=true]': { display: 'none' }
      }}
      data-marquee-track
    >
      {[...formatExamples, ...formatExamples].map((format, index) => (
        <FormatMarqueeCard
          key={index}
          format={format}
          duplicate={index >= formatExamples.length}
          onSelect={onSelect}
        />
      ))}
    </Flex>
  </Box>
)

const Hero = () => {
  const [selectedExample, setSelectedExample] = useState({
    value: formatExamples[0].value,
    version: 0
  })
  const selectExample = (value: string) => {
    setSelectedExample((current) => ({
      value,
      version: current.version + 1
    }))
  }

  return (
    <Box
      as='section'
      overflow='hidden'
      paddingTop={{ base: 12, md: 12 }}
      paddingBottom={16}
      id='top'
    >
      {/* soft brand glow behind the headline */}
      <Box
        position='absolute'
        top='-180px'
        left='50%'
        width='100%'
        maxWidth={'1200px'}
        height='1020px'
        backgroundImage='radial-gradient(closest-side, {colors.blue.500}, transparent 70%), radial-gradient(closest-side at 70% 60%, {colors.purple.500}, transparent 70%)'
        opacity={{ base: 0.25, _dark: 0.6 }}
        transform='translateX(-50%)'
        pointerEvents='none'
        aria-hidden
        filter='blur(90px)'
        rounded='full'
      />

      <VStack
        position='relative'
        maxWidth='1200px'
        textAlign='center'
        marginX='auto'
        paddingX={{ base: 5, md: 8 }}
      >
        <Heading
          as='h1'
          fontSize={{ base: '44px', md: '60px' }}
          fontWeight='bold'
          lineHeight={1}
          marginX='auto'
        >
          A smarter coordinate converter for maps, GIS &amp; location workflows
        </Heading>
        <Group gap={4} marginTop={6} hideBelow={'md'}>
          <Badge
            fontFamily={'mono'}
            fontWeight='bold'
            size={'lg'}
            variant='surface'
          >
            <Icon color={'blue.solid'}>
              <LuScanText />
            </Icon>
            Parses freeform coordinates
          </Badge>
          <Badge
            fontFamily={'mono'}
            fontWeight='bold'
            size={'lg'}
            variant='surface'
          >
            <Icon color={'blue.solid'}>
              <LuScanSearch />
            </Icon>
            Auto detects the format
          </Badge>
          <Badge
            fontFamily={'mono'}
            fontWeight='bold'
            size={'lg'}
            variant='surface'
          >
            <Icon color={'blue.solid'}>
              <LuRepeat />
            </Icon>
            Converts between systems
          </Badge>
        </Group>
        <Flex justifyContent='center' flexWrap='wrap' gap={3} marginTop={8}>
          <Button asChild colorPalette='blue' rounded='md' size='lg'>
            <a href='#try'>
              Try GeoSwap free{' '}
              <Icon>
                <LuArrowRight />
              </Icon>
            </a>
          </Button>
          <Button asChild rounded='md' size='lg' variant='outline'>
            <a href='#cta'>
              <Icon>
                <LuChrome />
              </Icon>{' '}
              Install extension
            </a>
          </Button>
        </Flex>
      </VStack>
      <VStack
        position={'relative'}
        gap={6}
        maxWidth='940px'
        marginTop={8}
        id='try'
        marginX='auto'
        paddingX={2}
      >
        <FormatMarquee onSelect={selectExample} />
        <ConverterPanel
          key={selectedExample.version}
          input={selectedExample.value}
          maxRows={5}
        />
      </VStack>
    </Box>
  )
}

export { Hero }
