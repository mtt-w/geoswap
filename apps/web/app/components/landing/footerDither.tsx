import { useEffect, useRef } from 'react'
import {
  isLit,
  pointerBoost,
  readThemeRgb,
  waveBrightness
} from '@/components/landing/dither'
import { useColorMode } from '@/components/ui'
import { Box } from '@chakra-ui/react'

const cell = 2
const pointerRadius = 140 / cell

// Client-only ordered-dither backdrop for the footer. It brightens near the
// pointer, follows the theme through a CSS variable, and draws a single static
// frame when the user prefers reduced motion.
const FooterDither = () => {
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

    const draw = () => {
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
      }

      const rect = canvas.getBoundingClientRect()
      const inside =
        pointer.x >= rect.left &&
        pointer.x <= rect.right &&
        pointer.y >= rect.top &&
        pointer.y <= rect.bottom
      if (inside) {
        const targetX = (pointer.x - rect.left) / cell
        const targetY = (pointer.y - rect.top) / cell
        if (glow.strength < 0.01) {
          glow.x = targetX
          glow.y = targetY
        }
        glow.x += (targetX - glow.x) * 0.25
        glow.y += (targetY - glow.y) * 0.25
      }
      glow.strength += ((inside ? 1 : 0) - glow.strength) * 0.12

      const data = image.data
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let v = waveBrightness(x, y, rows, time)
          if (glow.strength > 0.01) {
            v += pointerBoost(
              x - glow.x,
              y - glow.y,
              pointerRadius,
              glow.strength
            )
          }
          const i = (y * cols + x) * 4
          data[i] = color[0]
          data[i + 1] = color[1]
          data[i + 2] = color[2]
          data[i + 3] = isLit(v, x, y) ? 255 : 0
        }
      }
      context.putImageData(image, 0, 0)
      time += 0.035
    }

    draw()
    const resizeObserver = new ResizeObserver(draw)
    resizeObserver.observe(canvas)
    let timer: ReturnType<typeof setInterval> | undefined
    let observer: IntersectionObserver | undefined
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
    }
    const onLeave = () => {
      pointer.x = pointer.y = -9999
    }

    if (!reduceMotion) {
      timer = setInterval(() => {
        if (visible) draw()
      }, 60)
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
      })
      observer.observe(canvas)
      window.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerleave', onLeave)
    }

    return () => {
      resizeObserver.disconnect()
      clearInterval(timer)
      observer?.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [colorMode])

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
    >
      <canvas ref={canvasRef} />
    </Box>
  )
}

export { FooterDither }
