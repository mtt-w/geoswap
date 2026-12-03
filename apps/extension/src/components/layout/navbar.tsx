import type { ReactNode } from 'react'
import { CoordinateForm } from '@/components/coordinateForm'
import { ColorModeButton, Logo, Tooltip } from '@/components/ui'
import {
  storeFormatFallback,
  storeSelectedFormat,
  storeSubmitted,
  storeSubmittedValue
} from '@/utils/storage'
import { chakra, Flex, IconButton } from '@chakra-ui/react'
import { goldColor } from '@geoswap/ui/converter'
import { LuSlidersHorizontal, LuSparkles } from 'react-icons/lu'
import { NavLink, useNavigate } from 'react-router'

// A quiet hover for controls drawn straight onto the chrome.
const chromeHoverColor = { base: 'gray.200/70', _dark: 'gray.900/80' }

const NavIconLink = ({
  children,
  color = 'fg.muted',
  label,
  to
}: {
  children: ReactNode
  color?: string | { base: string; _dark: string }
  label: string
  to: string
}) => (
  <Tooltip content={label} openDelay={300}>
    <IconButton
      color={color}
      _hover={{ background: chromeHoverColor }}
      _currentPage={{ background: chromeHoverColor }}
      asChild
      rounded='md'
      size='sm'
      variant='ghost'
    >
      <NavLink aria-label={label} to={to}>
        {children}
      </NavLink>
    </IconButton>
  </Tooltip>
)

// The top bar, on the chrome: the mark (a fresh start), the coordinate input,
// then settings, Pro and the colour mode.
const Navbar = () => {
  const navigate = useNavigate()

  return (
    <Flex as='header' alignItems='center' gap={2} height={12} paddingX={2}>
      <Tooltip content='Clear and start over' openDelay={300}>
        <chakra.button
          display='flex'
          color='fg'
          cursor='pointer'
          aria-label='GeoSwap home, clears the result'
          focusVisibleRing='outside'
          onClick={async () => {
            await storeSubmitted.setValue(undefined)
            await storeFormatFallback.setValue(undefined)
            await storeSubmittedValue.setValue('')
            await storeSelectedFormat.setValue('Unknown')
            navigate('/')
          }}
          paddingX={1.5}
          rounded='sm'
          type='button'
        >
          <Logo height='16px' width='auto' variant='mark' />
        </chakra.button>
      </Tooltip>
      <CoordinateForm flex={1} />
      <Flex alignItems='center' gap={0.5}>
        <NavIconLink label='Settings' to='/settings'>
          <LuSlidersHorizontal />
        </NavIconLink>
        <NavIconLink color={goldColor} label='GeoSwap Pro' to='/pro'>
          <LuSparkles />
        </NavIconLink>
        <ColorModeButton
          color='fg.muted'
          _hover={{ color: 'fg', background: chromeHoverColor }}
          rounded='md'
          size='sm'
        />
      </Flex>
    </Flex>
  )
}

Navbar.displayName = 'Navbar'

export { Navbar }
