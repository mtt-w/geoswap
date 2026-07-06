import React, { useEffect } from 'react'
import { CoordinateForm, Logo } from '@/components'
import {
  ColorModeIcon,
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  useColorMode
} from '@/components/ui'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import { Flex, Group, IconButton, Image } from '@chakra-ui/react'
import { LuChevronDown, LuHouse } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router'

const Navbar = () => {
  const { toggleColorMode } = useColorMode()
  const navigation = useNavigate()
  const { pathname } = useLocation()
  const isHomePath = pathname === '/'

  const { setValue: setSubmitted } = useStorage(storeSubmitted)

  const handleNavHome = () => {
    setSubmitted(undefined)
    navigation('/')
  }

  const AppMenu = () => {
    return (
      <MenuRoot positioning={{ placement: 'bottom-end' }}>
        <MenuTrigger asChild>
          <Flex
            gap={1}
            marginTop={!isHomePath ? -1 : undefined}
            cursor={'pointer'}
            marginY={'auto'}
          >
            <Logo
              variant={isHomePath ? 'logo' : 'mark'}
              width={isHomePath ? 180 : 45}
            />
            <IconButton
              cursor={'inherit'}
              aria-label='Open Menu'
              size='sm'
              variant='ghost'
            >
              <LuChevronDown />
            </IconButton>
          </Flex>
        </MenuTrigger>
        <MenuContent border={'1px solid'} borderColor={'bg.emphasized'}>
          <MenuItem value='about' onClick={() => navigation('/pro')}>
            Go Pro
          </MenuItem>
          <MenuItem value='settings' onClick={() => navigation('/settings')}>
            Settings
          </MenuItem>
          <MenuSeparator />
          <Group gap='0' grow>
            <MenuItem
              value='main'
              onClick={() => handleNavHome()}
              width='14'
              gap='1'
              flexDirection='column'
              justifyContent='center'
            >
              <LuHouse />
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
  }

  return (
    <Flex
      position={'sticky'}
      zIndex={10}
      top={0}
      alignItems={'center'}
      justifyContent={'space-between'}
      background={'bg/70'}
      borderBottom={'2px solid {colors.bg.emphasized}'}
      backdropFilter={'blur(5px)'}
      paddingBlock={2}
      paddingInline={5}
    >
      <AppMenu />
      {!isHomePath && <CoordinateForm inline />}
    </Flex>
  )
}

Navbar.displayName = 'Navbar'

export { Navbar }
