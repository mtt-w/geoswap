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
  Tag,
  Text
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
        paddingX={{ base: 5, md: 8 }}
        borderLeft={index === 0 ? 'none' : '1px solid'}
        borderColor='border'
      >
        <Text
          fontSize={{ base: '3xl', md: '4xl' }}
          fontWeight='bold'
          fontFamily={'mono'}
          lineHeight='1'
        >
          <GradientText>{value}</GradientText>
        </Text>
        <Text fontSize='xs' color='fg.muted' marginTop={2}>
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
    aria-hidden={duplicate || undefined}
    flex='none'
    textAlign='left'
    minWidth='232px'
    paddingX={5}
    paddingY={4}
    background={raisedColor}
    border='1px solid'
    borderColor='border'
    rounded='lg'
    boxShadow='xs'
    transition='border-color 160ms ease'
    _hover={{ borderColor: 'blue.solid' }}
    onClick={(event) => {
      const selection = event.currentTarget.ownerDocument
        .getSelection()
        ?.toString()
        .trim()
      if (selection) return
      onSelect(format.inputValue ?? format.value)
    }}
  >
    <Flex alignItems='center' gap={2} marginBottom={2.5}>
      <FmtTag textTransform='uppercase'>{format.abbr}</FmtTag>
      <Text fontSize='xs' fontWeight='semibold' color='fg.subtle'>
        {format.name}
      </Text>
    </Flex>
    <Text
      fontFamily='mono'
      fontWeight='semibold'
      fontSize='sm'
      whiteSpace='nowrap'
    >
      {format.value}
    </Text>
  </Box>
)

const FormatMarquee = ({ onSelect }: { onSelect: (value: string) => void }) => (
  <Box id='formats' marginTop={12}>
    <Box
      position='relative'
      overflow='hidden'
      width='100vw'
      marginInline='calc(50% - 50vw)'
      paddingY={1.5}
      maskImage='linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)'
      css={{
        '&:hover [data-marquee-track]': { animationPlayState: 'paused' }
      }}
      _motionReduce={{ maskImage: 'none', width: 'auto', marginInline: 0 }}
    >
      <Flex
        data-marquee-track
        width='max-content'
        gap={3.5}
        animation={`${marqueeScroll} 56s linear infinite`}
        _motionReduce={{
          animation: 'none',
          flexWrap: 'wrap',
          width: 'full',
          justifyContent: 'center',
          '& [aria-hidden=true]': { display: 'none' }
        }}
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
      id='top'
      position='relative'
      overflow='hidden'
      paddingTop={{ base: 12, md: 16 }}
      paddingBottom={16}
    >
      {/* soft brand glow behind the headline */}
      <Box
        aria-hidden
        position='absolute'
        top='-180px'
        left='50%'
        transform='translateX(-50%)'
        width='1100px'
        height='520px'
        rounded='full'
        filter='blur(90px)'
        opacity={{ base: 0.16, _dark: 0.3 }}
        backgroundImage='radial-gradient(closest-side, {colors.blue.500}, transparent 70%), radial-gradient(closest-side at 70% 60%, {colors.lime.500}, transparent 70%)'
        pointerEvents='none'
      />
      <Box
        position='relative'
        maxWidth='1200px'
        marginX='auto'
        paddingX={{ base: 5, md: 8 }}
        textAlign='center'
      >
        <Heading
          as='h1'
          marginX='auto'
          fontWeight='bold'
          lineHeight='0.98'
          fontSize={{ base: '44px', md: '60px' }}
        >
          A smarter coordinate converter for maps, GIS &amp; location workflows
        </Heading>
        <Group marginTop={6} gap={4} hideBelow={'md'}>
          <Badge
            variant='surface'
            size={'lg'}
            fontFamily={'mono'}
            fontWeight='bold'
          >
            <Icon color={'blue.solid'}>
              <LuScanText />
            </Icon>
            Parses freeform coordinates
          </Badge>
          <Badge
            variant='surface'
            size={'lg'}
            fontFamily={'mono'}
            fontWeight='bold'
          >
            <Icon color={'blue.solid'}>
              <LuScanSearch />
            </Icon>
            Auto detects the format
          </Badge>
          <Badge
            variant='surface'
            size={'lg'}
            fontFamily={'mono'}
            fontWeight='bold'
          >
            <Icon color={'blue.solid'}>
              <LuRepeat />
            </Icon>
            Converts between systems
          </Badge>
        </Group>
        <Flex gap={3} justifyContent='center' marginTop={8} flexWrap='wrap'>
          <Button asChild colorPalette='blue' size='lg' rounded='md'>
            <a href='#try'>
              Try GeoSwap free{' '}
              <Icon>
                <LuArrowRight />
              </Icon>
            </a>
          </Button>
          <Button asChild variant='outline' size='lg' rounded='md'>
            <a href='#cta'>
              <Icon>
                <LuChrome />
              </Icon>{' '}
              Install extension
            </a>
          </Button>
        </Flex>

        <FormatMarquee onSelect={selectExample} />

        <Box maxWidth='940px' marginX='auto' id='try' marginTop={12}>
          <ConverterPanel
            key={selectedExample.version}
            input={selectedExample.value}
            maxRows={5}
          />
        </Box>

        <StatsRow />
      </Box>
    </Box>
  )
}

export { Hero }
