import { Box } from '@chakra-ui/react'
import React from 'react'

type Position = {
  x: number
  y: number
} | null

const MarkerIndicator = React.memo(
  ({ position, color = 'blue' }: { position: Position; color: string }) => {
    if (!position) return null
    return (
      <Box
        position={'absolute'}
        css={{
          '--height': '26px',
          '--offscreen-top': `clamp(5px, ${position.y}px, calc(100% - var(--height) - 5px))`,
          '--offscreen-left': `clamp(65px, ${position.x}px, calc(100% - 65px))`
        }}
        top={'var(--offscreen-top)'}
        left={'var(--offscreen-left)'}
        transform={'translateX(-50%)'}
        backgroundColor={`${color}.700`}
        color={'white'}
        padding={1}
        borderRadius={'sm'}
        width={'120px'}
        height={'var(--height)'}
        textAlign={'center'}
        zIndex={5}
        pointerEvents={'none'}
        userSelect={'none'}
        willChange={'top, left'}
        fontSize={'xs'}
      >
        Marker is offscreen
      </Box>
    )
  }
)

export { MarkerIndicator, type Position }
