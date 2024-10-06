import { CoordinateForm } from '@/components/coordinateForm'
import {
  ColorModeIcon,
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  useColorMode
} from '@/components/ui'
import { Flex, Group, IconButton, Image } from '@chakra-ui/react'
import React from 'react'
import { LuChevronDown, LuHome } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'
import Logo from 'react:@/assets/geoswap-logo.svg'
import LogoMark from 'react:@/assets/geoswap-mark.svg'

const Navbar = () => {
  const { toggleColorMode } = useColorMode()
  const navigation = useNavigate()
  let { pathname } = useLocation()
  const isHomePath = pathname === '/'

  const AppMenu = React.memo(() => {
    return (
      <MenuRoot positioning={{ placement: 'bottom-end' }}>
        <MenuTrigger asChild>
          <Flex marginTop={!isHomePath && -1}>
            {isHomePath ? <Logo width={200} /> : <LogoMark width={45} />}
            <IconButton variant='ghost' size='sm' aria-label='Open Menu'>
              <LuChevronDown />
            </IconButton>
          </Flex>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value='about' onClick={() => navigation('/about')}>
            About
          </MenuItem>
          <MenuItem value='settings' onClick={() => navigation('/settings')}>
            Settings
          </MenuItem>
          <MenuSeparator />
          <Group grow gap='0'>
            <MenuItem
              value='main'
              onClick={() => navigation('/')}
              width='14'
              gap='1'
              flexDirection='column'
              justifyContent='center'
            >
              <LuHome />
            </MenuItem>
            <MenuItem
              value='sheesh'
              width='14'
              gap='1'
              flexDirection='column'
              justifyContent='center'
              onClick={toggleColorMode}
            >
              <ColorModeIcon />
            </MenuItem>
          </Group>
        </MenuContent>
      </MenuRoot>
    )
  })

  return (
    <Flex
      alignItems={'center'}
      justifyContent={'space-between'}
      minHeight={'40px'}
      position={'relative'}
      zIndex={10}
    >
      <AppMenu />
      {!isHomePath && <CoordinateForm inline />}
    </Flex>
  )
}

Navbar.displayName = 'Navbar'

export { Navbar }
