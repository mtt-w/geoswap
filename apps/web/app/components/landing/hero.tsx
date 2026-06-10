import { useState } from 'react'
import {
  Box,
  Button,
  Flex,
  Group,
  Heading,
  Icon,
  Span,
  Tabs,
  Text
} from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import type { IconType } from 'react-icons'
import {
  LuArrowRight,
  LuChrome,
  LuRepeat,
  LuScanSearch,
  LuScanText
} from 'react-icons/lu'

import { ConverterPanel } from './converterPanel'
import { demoPresets, formatExamples, heroStats } from './data'
import { FmtTag, GradientText, raisedColor } from './primitives'

// Half the duplicated track plus half the card gap, per the design.
const marqueeScroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(calc(-50% - 7px)); }
`

const LeadPhrase = ({
  icon,
  children
}: {
  icon: IconType
  children: string
}) => (
  <Group
    as='span'
    gap={1.5}
    paddingY={0.5}
    paddingX={1}
    fontFamily={'mono'}
    fontWeight='medium'
    color='fg'
    bg='bg.muted'
    borderRadius={'sm'}
    border='1px solid'
    borderColor={'border.subtle'}
    marginY={0.5}
  >
    <Icon as={icon} color='blue.solid' boxSize={4} />
    <Text as={'span'}>{children}</Text>
  </Group>
)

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
const FormatMarquee = () => (
  <Box id='formats' marginTop={12}>
    <Text
      fontSize='xs'
      fontFamily='mono'
      letterSpacing='0.14em'
      textTransform='uppercase'
      color='fg.subtle'
      marginBottom={5}
    >
      One input, many notations
    </Text>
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
          <Box
            key={index}
            aria-hidden={index >= formatExamples.length || undefined}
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
        ))}
      </Flex>
    </Box>
  </Box>
)

const Hero = () => {
  const [tab, setTab] = useState(demoPresets[0].tab)
  const preset = demoPresets.find((p) => p.tab === tab) ?? demoPresets[0]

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
          letterSpacing='-0.045em'
          lineHeight='0.98'
          fontSize={{ base: '44px', md: '60px', lg: '70px' }}
        >
          A smarter <GradientText>coordinate converter</GradientText> for maps,
          GIS &amp; location workflows
        </Heading>
        <Text
          marginX='auto'
          marginTop={6}
          fontSize={{ base: 'md', md: 'lg' }}
          verticalAlign={'baseline'}
          color='fg.muted'
        >
          GeoSwap{' '}
          <LeadPhrase icon={LuScanText}>parses freeform text</LeadPhrase>,{' '}
          <LeadPhrase icon={LuScanSearch}>detects the format</LeadPhrase>, and{' '}
          <LeadPhrase icon={LuRepeat}>converts between systems</LeadPhrase> you
          actually use
        </Text>
        <Flex gap={3} justifyContent='center' marginTop={8} flexWrap='wrap'>
          <Button asChild colorPalette='blue' size='lg' rounded='md'>
            <a href='#try'>
              Try GeoSwap free <Icon as={LuArrowRight} />
            </a>
          </Button>
          <Button asChild variant='outline' size='lg' rounded='md'>
            <a href='#cta'>
              <Icon as={LuChrome} /> Install extension
            </a>
          </Button>
        </Flex>

        {/* Tabbed live demo */}
        <Box id='try' marginTop={12}>
          <Tabs.Root
            value={tab}
            onValueChange={(e) => setTab(e.value)}
            variant='enclosed'
            display='inline-flex'
            marginBottom={4}
          >
            <Tabs.List rounded='md'>
              {demoPresets.map((p) => (
                <Tabs.Trigger key={p.tab} value={p.tab} rounded='sm'>
                  {p.tab}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs.Root>
          <Box maxWidth='940px' marginX='auto'>
            <ConverterPanel
              key={preset.tab}
              preset={preset}
              maxRows={7}
              onPresetMatch={(index) => setTab(demoPresets[index].tab)}
            />
          </Box>
        </Box>

        <FormatMarquee />
        <StatsRow />
      </Box>
    </Box>
  )
}

export { Hero }
