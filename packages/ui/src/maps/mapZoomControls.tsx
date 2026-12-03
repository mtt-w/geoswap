import type { ReactNode, Ref, RefObject } from 'react'
import {
  Flex,
  IconButton,
  type FlexProps,
  type IconButtonProps
} from '@chakra-ui/react'
import { LuMinus, LuPlus, LuScan } from 'react-icons/lu'
import type { MapRef } from 'react-map-gl/maplibre'

import { Tooltip } from '../components/ui/tooltip'

// The bordered panel behind the map's control buttons. Shared so the zoom
// pair and the fit button come out the same size.
const controlPanel = {
  overflow: 'hidden',
  background: 'bg.panel',
  border: '1px solid',
  borderColor: 'border.emphasized',
  rounded: 'md'
} satisfies FlexProps

const buttonStyle = {
  focusVisibleRing: 'inside',
  rounded: 'none',
  size: { base: 'xs', md: '2xs' },
  variant: 'ghost'
} as const

interface MapControlButtonProps extends IconButtonProps {
  ref?: Ref<HTMLButtonElement>
  tooltip: ReactNode
  tooltipPlacement: 'left' | 'right'
}

export const MapControlButton = ({
  tooltip,
  tooltipPlacement,
  ...buttonProps
}: MapControlButtonProps) => (
  <Flex {...controlPanel}>
    <Tooltip
      content={tooltip}
      openDelay={300}
      positioning={{ placement: tooltipPlacement }}
    >
      <IconButton {...buttonStyle} {...buttonProps} />
    </Tooltip>
  </Flex>
)

interface MapZoomControlsProps extends FlexProps {
  // The fit button, shown when there is something to fit.
  fit?: { label: string; onFit: () => void }
  mapRef: RefObject<MapRef | null>
  // Before either zoom button moves the map.
  onZoom?: () => void
  // The side the fit button's tooltip opens on, away from the map's edge.
  tooltipPlacement: 'left' | 'right'
}

// Zoom in and out, and zoom to fit, stacked over a map's corner.
export const MapZoomControls = ({
  fit,
  mapRef,
  onZoom,
  tooltipPlacement,
  children,
  ...rest
}: MapZoomControlsProps) => (
  <Flex
    position='absolute'
    zIndex={2}
    alignItems='center'
    flexDirection='column'
    gap={2}
    {...rest}
  >
    <Flex flexDirection='column' {...controlPanel}>
      <IconButton
        borderBottomColor='border'
        aria-label='Zoom in'
        onClick={() => {
          onZoom?.()
          mapRef.current?.zoomIn()
        }}
        {...buttonStyle}
      >
        <LuPlus />
      </IconButton>
      <IconButton
        aria-label='Zoom out'
        onClick={() => {
          onZoom?.()
          mapRef.current?.zoomOut()
        }}
        {...buttonStyle}
      >
        <LuMinus />
      </IconButton>
    </Flex>
    {fit ? (
      <MapControlButton
        aria-label={fit.label}
        onClick={fit.onFit}
        tooltip={fit.label}
        tooltipPlacement={tooltipPlacement}
      >
        <LuScan />
      </MapControlButton>
    ) : null}
    {children}
  </Flex>
)
