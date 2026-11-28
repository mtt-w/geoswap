import { useEffect, useRef } from 'react'
import {
  coolHeat,
  createHeatTrail,
  isLit,
  readThemeRgb,
  stampHeat,
  waveCell,
  waveColumns,
  waveRows
} from '@/components/landing/dither'
import { useColorMode } from '@/components/ui'
import { Box, type BoxProps } from '@chakra-ui/react'

const cell = 2
const pointerRadius = 140 / cell
// The glow's peak (0.45) takes ~900ms to cool, so the trail lingers behind
// the cursor before it dissipates.
const coolPerMs = 0.45 / 900

// Client-only ordered-dither backdrop for the hero and footer. The dots are
// densest at the `densest` edge and fade out toward the other. It brightens
// near the pointer, follows the theme through a CSS variable, and draws a
// single static frame when the user prefers reduced motion.
const DitherBackdrop = ({
  densest = 'bottom',
  edgeGap,
  ...props
}: BoxProps & { densest?: 'top' | 'bottom'; edgeGap?: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { colorMode } = useColorMode()

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    const pointer = { x: -9999, y: -9999 }
    const glow = { x: 0, y: 0, strength: 0 }
    let time = 0
    let visible = true
    let image: ImageData | undefined
    let colorCss: string | undefined
    let color: ReturnType<typeof readThemeRgb>
    let paintedCss: string | undefined
    let columns = waveColumns(0)
    let trail = createHeatTrail(0, 0)

    // `elapsed` is the ms since the last frame; easing and wave speed scale
    // with it so the motion is the same at any frame rate.
    const draw = (elapsed = 0) => {
      if (!canvas.clientWidth || !canvas.clientHeight) return
      const nextColor = getComputedStyle(canvas).color
      if (nextColor !== colorCss) {
        colorCss = nextColor
        color = readThemeRgb(nextColor)
      }
      if (!color) return
      const cols = Math.ceil(canvas.clientWidth / cell)
      const rows = Math.ceil(canvas.clientHeight / cell)
      if (!image || image.width !== cols || image.height !== rows) {
        canvas.width = cols
        canvas.height = rows
        image = context.createImageData(cols, rows)
        columns = waveColumns(cols)
        trail = createHeatTrail(cols, rows)
        paintedCss = undefined
      }
      const data = image.data
      // Every pixel shares the theme colour; only alpha changes per frame.
      if (paintedCss !== colorCss) {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = color[0]
          data[i + 1] = color[1]
          data[i + 2] = color[2]
        }
        paintedCss = colorCss
      }

      const rect = canvas.getBoundingClientRect()
      const inside =
        pointer.x >= rect.left &&
        pointer.x <= rect.right &&
        pointer.y >= rect.top &&
        pointer.y <= rect.bottom
      const fade = 1 - Math.pow(0.85, elapsed / 16)
      const entering = glow.strength < 0.01
      glow.strength += ((inside ? 1 : 0) - glow.strength) * fade
      coolHeat(trail, coolPerMs * elapsed)
      if (inside) {
        const targetX = (pointer.x - rect.left) / cell
        const targetY = (pointer.y - rect.top) / cell
        if (entering) {
          glow.x = targetX
          glow.y = targetY
        }
        const fromX = glow.x
        const fromY = glow.y
        // Closes ~60% of the gap every 16ms: tight on the cursor, still smooth.
        const follow = 1 - Math.pow(0.4, elapsed / 16)
        glow.x += (targetX - glow.x) * follow
        glow.y += (targetY - glow.y) * follow
        // Stamp along the move so a fast flick leaves a body, not beads.
        const steps = Math.max(
          1,
          Math.ceil(
            Math.hypot(glow.x - fromX, glow.y - fromY) / (pointerRadius / 4)
          )
        )
        for (let step = 1; step <= steps; step++) {
          stampHeat(
            trail,
            fromX + ((glow.x - fromX) * step) / steps,
            fromY + ((glow.y - fromY) * step) / steps,
            pointerRadius,
            glow.strength
          )
        }
      }

      const field = waveRows(
        rows,
        time,
        densest,
        edgeGap === undefined ? undefined : edgeGap / cell
      )
      const { heat } = trail
      for (let y = 0; y < rows; y++) {
        const warmRow = y >= trail.minY && y <= trail.maxY
        // The wave never exceeds the row's fade, and no Bayer threshold is
        // below 0.5/16, so a faded row without heat is all dark.
        if (!warmRow && field.fade[y] * 16 <= 0.5) {
          for (let i = y * cols * 4 + 3; i < (y + 1) * cols * 4; i += 4) {
            data[i] = 0
          }
          continue
        }
        for (let x = 0; x < cols; x++) {
          const v = waveCell(columns, field, x, y) + heat[y * cols + x]
          data[(y * cols + x) * 4 + 3] = isLit(v, x, y) ? 255 : 0
        }
      }
      context.putImageData(image, 0, 0)
      time += 0.035 * (elapsed / 60)
    }

    draw()
    const resizeObserver = new ResizeObserver(() => draw())
    resizeObserver.observe(canvas)
    let frame = 0
    let last = 0
    let observer: IntersectionObserver | undefined
    // One draw per display frame, and none while off screen.
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (visible) draw(Math.min(now - (last || now), 100))
      last = now
    }
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
    }
    const onLeave = () => {
      pointer.x = pointer.y = -9999
    }

    if (!reduceMotion) {
      frame = requestAnimationFrame(tick)
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
      })
      observer.observe(canvas)
      window.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerleave', onLeave)
    }

    return () => {
      resizeObserver.disconnect()
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [colorMode, densest, edgeGap])

  return (
    <Box
      position='absolute'
      display='block'
      width='full'
      height='full'
      color='border'
      opacity={0.55}
      pointerEvents='none'
      aria-hidden
      asChild
      inset={0}
      style={{ imageRendering: 'pixelated' }}
      {...props}
    >
      <canvas ref={canvasRef} />
    </Box>
  )
}

export { DitherBackdrop }
