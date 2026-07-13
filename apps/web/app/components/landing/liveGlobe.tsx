import { useEffect, useRef, useState } from 'react'
import { Box, Flex, Span, Stack, Text } from '@chakra-ui/react'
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
    border='1px solid'
    borderColor='blue.950'
    boxShadow='inset 0 0 60px rgba(0,0,0,0.6), 0 0 60px rgba(56,140,230,0.18)'
    aria-hidden
    inset='6%'
    rounded='full'
  ></Box>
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
    let cobeStyleObserver: MutationObserver | undefined
    let visibilityStyle: HTMLStyleElement | undefined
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
        const existingStyles = new Set(
          document.head.querySelectorAll<HTMLStyleElement>('style')
        )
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
            id: f.id,
            location: [f.lat, f.lng],
            size: 0.05
          })),
          markerElevation: 0
        })
        // COBE v2 rewrites its global visibility rule on every update, which
        // can prevent Chrome DevTools from populating its Styles panel. Keep
        // that rule detached and mirror it only when visibility really changes.
        const cobeStyle = [
          ...document.head.querySelectorAll<HTMLStyleElement>('style')
        ].find(
          (style) =>
            !existingStyles.has(style) &&
            style.textContent?.startsWith(':root{')
        )
        if (cobeStyle) {
          cobeStyle.remove()
          let lastCssText = cobeStyle.textContent ?? ''
          visibilityStyle = document.createElement('style')
          visibilityStyle.textContent = lastCssText
          document.head.appendChild(visibilityStyle)

          cobeStyleObserver = new MutationObserver(() => {
            const cssText = cobeStyle.textContent ?? ''
            if (cssText !== lastCssText && visibilityStyle) {
              lastCssText = cssText
              visibilityStyle.textContent = cssText
            }
          })
          cobeStyleObserver.observe(cobeStyle, {
            childList: true,
            characterData: true,
            subtree: true
          })
        }
        // cobe v2 has no internal loop — each update() renders one frame.
        const spin = () => {
          phi += 0.0008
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
      cobeStyleObserver?.disconnect()
      visibilityStyle?.remove()
      globe?.destroy()
    }
  }, [])

  const recent = [0, 1, 2, 3].map(
    (k) => liveFeed[(index - k + liveFeed.length * 2) % liveFeed.length]
  )

  return (
    <Stack>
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
        {liveFeed.map((feed) => (
          <Flex
            key={feed.id}
            position='absolute'
            zIndex={1}
            alignItems='center'
            gap={1.5}
            maxWidth='240px'
            background='blackAlpha.800'
            border='1px solid'
            borderColor='whiteAlpha.300'
            boxShadow='md'
            transform='translate(-50%, -8px)'
            whiteSpace='nowrap'
            pointerEvents='none'
            transition='opacity 350ms ease, filter 350ms ease'
            aria-hidden
            paddingX={2}
            paddingY={1}
            rounded='md'
            style={{
              positionAnchor: `--cobe-${feed.id}`,
              bottom: 'anchor(top)',
              left: 'anchor(center)',
              opacity: `var(--cobe-visible-${feed.id}, 0)`,
              filter: `blur(var(--cobe-visible-${feed.id}, 8px))`
            }}
            willChange='opacity, filter'
          >
            <Span
              color='blue.300'
              fontFamily='mono'
              fontSize='2xs'
              fontWeight='bold'
            >
              {feed.format}
            </Span>
            <Span color='whiteAlpha.900' fontFamily='mono' fontSize='2xs'>
              {feed.coordinate}
            </Span>
          </Flex>
        ))}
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
              key={feed.id}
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
                color='blue.300'
                fontFamily='mono'
                fontSize='xs'
                fontWeight='bold'
                whiteSpace='nowrap'
              >
                {feed.format}
              </Span>
              <Span
                flex={1}
                minWidth={0}
                color='whiteAlpha.900'
                fontFamily='mono'
                fontSize='xs'
                overflowWrap='anywhere'
              >
                {feed.coordinate}
              </Span>
              <Span color='whiteAlpha.600' fontSize='2xs' whiteSpace='nowrap'>
                {feed.placeName}
              </Span>
            </Flex>
          ))}
        </Flex>
      </Box>
    </Stack>
  )
}

export { LiveGlobe }
