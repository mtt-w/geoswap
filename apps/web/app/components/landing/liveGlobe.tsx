import { useEffect, useRef, useState } from 'react'
import { liveFeed } from '@/components/landing/data'
import { readThemeRgb } from '@/components/landing/dither'
import { useColorMode } from '@/components/ui'
import { Box, Flex, Span } from '@chakra-ui/react'

type Rgb = [number, number, number]

const normalizeRgb = ([r, g, b]: Rgb): Rgb => [r / 255, g / 255, b / 255]

const cycleMs = 3200
const radians = (degrees: number) => (degrees * Math.PI) / 180

// Signed shortest rotation from angle `from` to angle `to`.
const shortestTurn = (from: number, to: number) =>
  ((((to - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) -
  Math.PI

// CSS fallback globe, shown until cobe loads (and permanently if it can't).
const FallbackGlobe = () => (
  <Box
    position='absolute'
    border='1px solid'
    borderColor='border'
    aria-hidden
    inset='3%'
    rounded='full'
  />
)

// cobe WebGL globe that turns to each example conversion in the feed and
// labels it. cobe is dynamically imported on the client; offline it degrades
// to the CSS globe. Follows the color mode.
const LiveGlobe = () => {
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const { colorMode } = useColorMode()
  const targetRef = useRef(liveFeed[0])
  const active = liveFeed[index]

  useEffect(() => {
    targetRef.current = active
  }, [active])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(
      () => setIndex((i) => (i + 1) % liveFeed.length),
      cycleMs
    )
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const host = canvasHostRef.current
    if (!host) return
    const dark = colorMode === 'dark'
    let destroyed = false
    let globe: import('cobe').Globe | undefined
    let cobeStyleObserver: MutationObserver | undefined
    let visibilityStyle: HTMLStyleElement | undefined
    let frame = 0
    let textureRefresh: ReturnType<typeof setTimeout> | undefined
    let resizeObserver: ResizeObserver | undefined
    let visibilityObserver: IntersectionObserver | undefined
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let width = host.clientWidth
    // Face the point the active label belongs to.
    const focusOf = (item: (typeof liveFeed)[number]) => ({
      phi: -radians(item.lng) - Math.PI / 2,
      theta: radians(item.lat) * 0.6
    })
    let { phi, theta } = focusOf(targetRef.current)
    ;(async () => {
      try {
        const { default: createGlobe } = await import('cobe')
        if (destroyed) return
        const styles = getComputedStyle(host)
        const readColor = (token: string) =>
          readThemeRgb(
            styles.getPropertyValue(`--chakra-colors-${token}`).trim()
          )
        const baseColor = readColor(dark ? 'gray-800' : 'gray-100')
        const markerColor = readColor('blue-solid')
        const glowColor = readColor(dark ? 'gray-950' : 'gray-50')
        if (!baseColor || !markerColor || !glowColor) return
        // COBE wraps the canvas in its own DOM, so React owns only the host.
        const canvas = document.createElement('canvas')
        canvas.style.width = canvas.style.height = '100%'
        host.appendChild(canvas)
        width = host.clientWidth
        const existingStyles = new Set(
          document.head.querySelectorAll<HTMLStyleElement>('style')
        )
        globe = createGlobe(canvas, {
          devicePixelRatio: dpr,
          width,
          height: width,
          phi,
          theta,
          mapSamples: 16000,
          markerColor: normalizeRgb(markerColor),
          markers: liveFeed.map((f) => ({
            id: f.id,
            location: [f.lat, f.lng],
            size: 0.025
          })),
          markerElevation: 0,
          scale: 1.12,
          dark: dark ? 1 : 0,
          diffuse: dark ? 1.2 : 1.1,
          mapBrightness: dark ? 4.2 : 1.6,
          baseColor: normalizeRgb(baseColor),
          glowColor: normalizeRgb(glowColor)
        })
        if (canvas.parentElement === host) {
          canvas.remove()
          setLoaded(false)
          return
        }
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
        // cobe v2 has no internal loop: each update() renders one frame. Ease
        // toward the active item's location unless motion is reduced.
        const render = () => {
          if (!reduceMotion) {
            const focus = focusOf(targetRef.current)
            phi += shortestTurn(phi, focus.phi) * 0.04
            theta += (focus.theta - theta) * 0.04
          }
          globe?.update({ phi, theta })
          if (!reduceMotion) frame = requestAnimationFrame(render)
        }
        if (reduceMotion) {
          render()
        } else {
          visibilityObserver = new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame)
            if (entry.isIntersecting) frame = requestAnimationFrame(render)
          })
          visibilityObserver.observe(host)
        }
        // COBE uploads its map texture asynchronously and leaves redraws to callers.
        textureRefresh = setTimeout(() => globe?.update({ phi, theta }), 250)
        resizeObserver = new ResizeObserver(() => {
          const nextWidth = host.clientWidth
          if (nextWidth === width || !nextWidth) return
          width = nextWidth
          globe?.update({ width, height: width })
        })
        resizeObserver.observe(host)
        setLoaded(true)
      } catch {
        setLoaded(false)
      }
    })()
    return () => {
      destroyed = true
      cancelAnimationFrame(frame)
      clearTimeout(textureRefresh)
      resizeObserver?.disconnect()
      visibilityObserver?.disconnect()
      cobeStyleObserver?.disconnect()
      visibilityStyle?.remove()
      globe?.destroy()
      host.replaceChildren()
    }
  }, [colorMode])

  return (
    <Box
      position='relative'
      flex='0 1 520px'
      width='full'
      maxWidth='520px'
      aspectRatio='1 / 1'
      marginX='auto'
    >
      {!loaded && <FallbackGlobe />}
      <Box ref={canvasHostRef} width='full' height='full' aria-hidden />
      <Flex
        key={active.id}
        position='absolute'
        zIndex={1}
        alignItems='center'
        gap={2}
        fontFamily='mono'
        fontSize='11px'
        background='bg.panel'
        border='1px solid'
        borderColor='border'
        boxShadow='xs'
        transform='translate(-50%, -8px)'
        whiteSpace='nowrap'
        pointerEvents='none'
        aria-hidden
        paddingX={2.5}
        paddingY={1.5}
        rounded='md'
        style={{
          positionAnchor: `--cobe-${active.id}`,
          bottom: 'anchor(top)',
          left: 'anchor(center)',
          opacity: `var(--cobe-visible-${active.id}, 0)`
        }}
      >
        <Span color='blue.fg' fontWeight='semibold' letterSpacing='0.04em'>
          {active.format}
        </Span>
        <Span>{active.coordinate}</Span>
      </Flex>
    </Box>
  )
}

export { LiveGlobe }
