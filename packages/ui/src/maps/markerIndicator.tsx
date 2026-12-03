import { Button } from '@chakra-ui/react'

type Position = {
  x: number
  y: number
} | null

// A pill at the map edge nearest an offscreen marker; clicking it recenters.
const MarkerIndicator = ({
  position,
  color = 'blue',
  onClick
}: {
  position: Position
  color: string
  onClick: () => void
}) => {
  if (!position) return null

  return (
    <Button
      position={'absolute'}
      zIndex={5}
      top={'var(--offscreen-top)'}
      left={'var(--offscreen-left)'}
      alignItems={'center'}
      width={'120px'}
      height={'var(--height)'}
      transform={'translateX(-50%)'}
      userSelect={'none'}
      aria-label='Recenter map on marker'
      colorPalette={color}
      css={{
        '--height': '26px',
        '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
        '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
      }}
      onClick={onClick}
      size={'2xs'}
      type='button'
      variant={'surface'}
      willChange={'top, left'}
    >
      Marker is offscreen
    </Button>
  )
}

export { MarkerIndicator, type Position }
