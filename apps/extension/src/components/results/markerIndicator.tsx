import { Button } from '@chakra-ui/react'

type Position = {
  x: number
  y: number
} | null

type MarkerIndicatorProps = {
  position: Position
  color: string
  onClick: () => void
}

const MarkerIndicator = ({
  position,
  color = 'blue',
  onClick
}: MarkerIndicatorProps) => {
  if (!position) return null
  return (
    <Button
      type='button'
      aria-label='Recenter map on marker'
      onClick={onClick}
      position={'absolute'}
      css={{
        '--height': '26px',
        '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
        '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
      }}
      height={'var(--height)'}
      top={'var(--offscreen-top)'}
      left={'var(--offscreen-left)'}
      transform={'translateX(-50%)'}
      alignItems={'center'}
      variant={'surface'}
      colorPalette={color}
      width={'120px'}
      zIndex={5}
      userSelect={'none'}
      willChange={'top, left'}
      size={'2xs'}
    >
      Marker is offscreen
    </Button>
  )
}

export { MarkerIndicator, type Position }
