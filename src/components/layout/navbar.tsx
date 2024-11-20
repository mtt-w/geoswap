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
import useIsProAccount from '@/hooks/useIsProAccount'
import type { ValidationResult } from '@/utils/validateCoordinates'
import { Flex, Group, IconButton } from '@chakra-ui/react'
import React, { useEffect, useMemo } from 'react'
import { LuChevronDown, LuHome } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'
import Logo from 'react:@/assets/geoswap-logo.svg'
import LogoMark from 'react:@/assets/geoswap-mark.svg'

import { useStorage } from '@plasmohq/storage/hook'

const Navbar = React.memo(() => {
  const { toggleColorMode } = useColorMode()
  const navigation = useNavigate()
  let { pathname } = useLocation()
  const isHomePath = pathname === '/'

  const [_submitted, setSubmitted] = useStorage<ValidationResult>('submitted')

  const handleNavHome = () => {
    setSubmitted(null)
    navigation('/')
  }

  const isPro = useIsProAccount()

  const AppMenu = useMemo(() => {
    return isPro ? (
      <MenuRoot positioning={{ placement: 'bottom-end' }}>
        <MenuTrigger asChild>
          <Flex
            marginTop={!isHomePath && -1}
            cursor={'pointer'}
            marginY={'auto'}
            gap={1}
          >
            {isHomePath ? <Logo width={180} /> : <LogoMark width={45} />}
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
    ) : (
      <Flex
        marginTop={!isHomePath && -1}
        cursor={'pointer'}
        marginY={'auto'}
        height={'36px'}
      >
        {isHomePath ? (
          <Logo width={180} onClick={() => handleNavHome()} />
        ) : (
          <LogoMark width={45} onClick={() => handleNavHome()} />
        )}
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
