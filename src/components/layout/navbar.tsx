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
import useIsProAccount from '@/hooks/useIsProAccount'
import { useStorage } from '@/hooks/useStorage'
import { storeSubmitted } from '@/utils/storage'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Flex, Group, IconButton, Image } from '@chakra-ui/react'
import React, { useEffect, useMemo } from 'react'
import { LuChevronDown, LuHouse } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'

const Navbar = React.memo(() => {
  const { toggleColorMode } = useColorMode()
  const navigation = useNavigate()
  let { pathname } = useLocation()
  const isHomePath = pathname === '/'

  const { setValue: setSubmitted } = useStorage(storeSubmitted)

  const handleNavHome = () => {
    setSubmitted({})
    navigation('/')
  }

  const isPro = useIsProAccount()

  const AppMenu = useMemo(() => {
    return isPro ? (
      <MenuRoot positioning={{ placement: 'bottom-end' }}>
        <MenuTrigger asChild>
          <Flex
            marginTop={!isHomePath ? -1 : undefined}
            cursor={'pointer'}
            marginY={'auto'}
            gap={1}
          >
            <Logo
              variant={isHomePath ? 'logo' : 'mark'}
              width={isHomePath ? 180 : 45}
            />
            <IconButton
              variant='ghost'
              size='sm'
              aria-label='Open Menu'
              cursor={'inherit'}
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
          <Group grow gap='0'>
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
    ) : (
      <Flex
        marginTop={!isHomePath ? -1 : undefined}
        cursor={'pointer'}
        marginY={'auto'}
        height={'36px'}
      >
        <Logo
          variant={isHomePath ? 'logo' : 'mark'}
          width={isHomePath ? 180 : 45}
        />
      </Flex>
    )
  }, [isPro, isHomePath, navigation, toggleColorMode])

  return (
    <Flex
      alignItems={'center'}
      justifyContent={'space-between'}
      minHeight={'40px'}
      position={'sticky'}
      top={0}
      zIndex={10}
      borderBottom={'2px solid'}
      borderColor={'bg.emphasized'}
      background={'bg/70'}
      backdropFilter={'blur(5px)'}
      paddingInline={5}
      paddingBlock={2}
    >
      {AppMenu}
      {!isHomePath && <CoordinateForm inline />}
    </Flex>
  )
})

Navbar.displayName = 'Navbar'

export { Navbar }
