import {
  Button,
  ColorModeButton,
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui'
import { Box, Group } from '@chakra-ui/react'
import React from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'

const AppWrapper = () => {
  const navigation = useNavigate()
  let location = useLocation()

  const AppMenu = () => {
    return (
      <MenuRoot positioning={{ placement: 'right-start' }}>
        <MenuTrigger asChild>
          <Button variant='outline' size='sm'>
            Menu
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value='about' onClick={() => navigation('/about')}>
            About
          </MenuItem>
          <MenuItem value='settings' onClick={() => navigation('/settings')}>
            Settings
          </MenuItem>
          {location.pathname !== '/' && (
            <>
              <MenuSeparator />
              <MenuItem value='main' onClick={() => navigation('/')}>
                Back to app
              </MenuItem>
            </>
          )}
        </MenuContent>
      </MenuRoot>
    )
  }

  return (
    <Box padding={5}>
      <Group>
        <AppMenu />
        <ColorModeButton />
      </Group>
      <Outlet />
    </Box>
  )
}

export { AppWrapper }
