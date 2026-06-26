import { useEffect, useRef, useState } from 'react'
import { Box, Flex, Span, Text } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

import { liveFeed } from './data'

const pulse = keyframes`
  0% { transform: scale(1); opacity: 0.6; }
  100% { transform: scale(2.4); opacity: 0; }
`

// Ocean-palette marker color for the cobe globe (RGB 0–1 triple).
const markerRGB: [number, number, number] = [0.05, 0.55, 0.85]

// CSS fallback globe, shown until cobe loads (and permanently if it can't).
const FallbackGlobe = () => (
  <Box
    position='absolute'
    background='radial-gradient(38% 38% at 36% 32%, rgba(120,180,240,0.5), rgba(20,32,56,0.95) 70%)'
    border='1px solid'
    borderColor='whiteAlpha.300'
    boxShadow='inset 0 0 60px rgba(0,0,0,0.6), 0 0 60px rgba(56,140,230,0.18)'
    aria-hidden
    inset='6%'
    rounded='full'
  >
    <Box
      position='absolute'
      width='full'
      height='full'
      opacity={0.4}
      asChild
      inset={0}
    >
      <svg viewBox='0 0 100 100'>
        {[20, 35, 50, 65, 80].map((y) => (
          <ellipse
            key={y}
            cx='50'
            cy='50'
            rx='46'
            ry={(50 - Math.abs(50 - y)) * 0.92}
            fill='none'
            stroke='rgba(150,190,240,0.4)'
            strokeWidth='0.4'
          />
        ))}
        {[20, 35, 50, 65, 80].map((x) => (
          <line
            key={x}
            x1={x}
            y1='6'
            x2={x}
            y2='94'
            stroke='rgba(150,190,240,0.3)'
            strokeWidth='0.4'
          />
        ))}
      </svg>
    </Box>
  </Box>
)

// cobe WebGL globe with a live conversion-feed ticker. cobe is dynamically
// imported on the client; offline it degrades to the CSS globe. Always styled
// dark because it lives inside the bold dark footer.
const LiveGlobe = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const id = setInterval(
      () => setIndex((i) => (i + 1) % liveFeed.length),
      2400
    )
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    let destroyed = false
    let globe: import('cobe').Globe | undefined
    let frame = 0
    let phi = 0
    const canvas = canvasRef.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = wrapRef.current?.offsetWidth ?? 360
    const measure = () => {
      width = wrapRef.current?.offsetWidth ?? 360
    }
    ;(async () => {
      try {
        const { default: createGlobe } = await import('cobe')
        if (destroyed || !canvas) return
        globe = createGlobe(canvas, {
          devicePixelRatio: dpr,
          width: width * dpr,
          height: width * dpr,
          phi: 0,
          theta: 0.28,
          dark: 1,
          diffuse: 1.25,
          mapSamples: 13000,
          mapBrightness: 5.4,
          baseColor: [0.2, 0.27, 0.4],
          markerColor: markerRGB,
          glowColor: [0.07, 0.11, 0.2],
          markers: liveFeed.map((f) => ({
            location: [f.lat, f.lng],
            size: 0.05
          }))
        })
        // cobe v2 has no internal loop — each update() renders one frame.
        const spin = () => {
          phi += 0.0032
          globe?.update({ phi, width: width * dpr, height: width * dpr })
          frame = requestAnimationFrame(spin)
        }
        frame = requestAnimationFrame(spin)
        setLoaded(true)
      } catch {
        setLoaded(false)
      }
    })()
    window.addEventListener('resize', measure)
    return () => {
      destroyed = true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
      globe?.destroy()
    }
  }, [])

  const recent = [0, 1, 2, 3].map(
    (k) => liveFeed[(index - k + liveFeed.length * 2) % liveFeed.length]
  )

  return (
    <Box width='full' maxWidth='440px' marginLeft={{ lg: 'auto' }}>
      <Box
        ref={wrapRef}
        position='relative'
        width='full'
        maxWidth='360px'
        aspectRatio='1 / 1'
        marginX='auto'
      >
        {!loaded && <FallbackGlobe />}
        <Box
          width='full'
          height='full'
          opacity={loaded ? 1 : 0}
          transition='opacity 500ms'
          asChild
        >
          <canvas ref={canvasRef} />
        </Box>
        <Box
          position='absolute'
          background='radial-gradient(closest-side, rgba(56,140,230,0.16), transparent 72%)'
          pointerEvents='none'
          aria-hidden
          inset='-10%'
          rounded='full'
        />
      </Box>

      {/* Live feed ticker */}
      <Box marginTop={4}>
        <Flex alignItems='center' gap={2} marginBottom={3}>
          <Box position='relative' width='8px' height='8px'>
            <Box
              position='absolute'
              background='green.400'
              inset={0}
              rounded='full'
            />
            <Box
              position='absolute'
              opacity={0.5}
              border='1.5px solid'
              borderColor='green.400'
              animation={`${pulse} 2.4s ease-out infinite`}
              inset='-3px'
              rounded='full'
            />
          </Box>
          <Text
            color='whiteAlpha.700'
            fontFamily='mono'
            fontSize='2xs'
            fontWeight='bold'
            letterSpacing='0.14em'
            textTransform='uppercase'
          >
            Example conversions
          </Text>
        </Flex>
        <Flex flexDirection='column' gap={1.5}>
          {recent.map((feed, k) => (
            <Flex
              key={`${index}-${k}`}
              alignItems='center'
              gap={2.5}
              background={k === 0 ? 'whiteAlpha.100' : 'whiteAlpha.50'}
              opacity={1 - k * 0.22}
              border='1px solid'
              borderColor={k === 0 ? 'whiteAlpha.200' : 'whiteAlpha.100'}
              transition='all 300ms ease'
              paddingX={2.5}
              paddingY={2}
              rounded='md'
            >
              <Span
                color='whiteAlpha.900'
                fontFamily='mono'
                fontSize='xs'
                whiteSpace='nowrap'
              >
                {feed.lat.toFixed(2)}, {feed.lng.toFixed(2)}
              </Span>
              <Span color='whiteAlpha.400' fontSize='xs'>
                →
              </Span>
              <Span
                overflow='hidden'
                maxWidth='130px'
                color='blue.300'
                fontFamily='mono'
                fontSize='xs'
                fontWeight='bold'
                whiteSpace='nowrap'
                textOverflow='ellipsis'
              >
                {feed.to} {feed.out}
              </Span>
              <Span flex={1} />
              <Span color='whiteAlpha.600' fontSize='2xs' whiteSpace='nowrap'>
                {feed.place}
              </Span>
            </Flex>
          ))}
        </Flex>
      </Box>
    </Box>
  )
}

export { LiveGlobe }
