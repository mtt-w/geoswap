'use client'

import * as React from 'react'
import type { IconButtonProps, SpanProps } from '@chakra-ui/react'
import { ClientOnly, IconButton, Skeleton, Span } from '@chakra-ui/react'
import { ThemeProvider, useTheme } from 'next-themes'
import type { ThemeProviderProps } from 'next-themes'
import { LuMoon, LuSun } from 'react-icons/lu'

// next-themes renders an inline script that applies the theme before paint.
// It only matters in server-rendered HTML; on the client React never runs it
// and warns, so mark it as a data block there.
const themeScriptProps =
  typeof window === 'undefined' ? undefined : { type: 'application/json' }

export function ColorModeProvider(props: ThemeProviderProps) {
  return (
    <ThemeProvider
      attribute='class'
      disableTransitionOnChange
      scriptProps={themeScriptProps}
      {...props}
    />
  )
}

export type ColorMode = 'light' | 'dark'

export interface UseColorModeReturn {
  colorMode: ColorMode
  setColorMode: (colorMode: ColorMode) => void
  toggleColorMode: () => void
}

export function useColorMode(): UseColorModeReturn {
  const { resolvedTheme, setTheme, forcedTheme } = useTheme()
  const colorMode = forcedTheme || resolvedTheme
  const toggleColorMode = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
  }
  return {
    colorMode: colorMode as ColorMode,
    setColorMode: setTheme,
    toggleColorMode
  }
}

export function useColorModeValue<T>(light: T, dark: T) {
  const { colorMode } = useColorMode()
  return colorMode === 'dark' ? dark : light
}

export function ColorModeIcon() {
  const { colorMode } = useColorMode()
  return colorMode === 'dark' ? <LuMoon /> : <LuSun />
}

interface ColorModeButtonProps extends Omit<IconButtonProps, 'aria-label'> {}

export const ColorModeButton = React.forwardRef<
  HTMLButtonElement,
  ColorModeButtonProps
>(function ColorModeButton(props, ref) {
  const { toggleColorMode } = useColorMode()
  return (
    <ClientOnly fallback={<Skeleton boxSize='8' />}>
      <IconButton
        ref={ref}
        aria-label='Toggle color mode'
        onClick={toggleColorMode}
        size='sm'
        variant='ghost'
        {...props}
      >
        <ColorModeIcon />
      </IconButton>
    </ClientOnly>
  )
})

export const LightMode = React.forwardRef<HTMLSpanElement, SpanProps>(
  function LightMode(props, ref) {
    return (
      <Span
        className='chakra-theme light'
        ref={ref}
        display='contents'
        color='fg'
        colorPalette='gray'
        colorScheme='light'
        {...props}
      />
    )
  }
)

export const DarkMode = React.forwardRef<HTMLSpanElement, SpanProps>(
  function DarkMode(props, ref) {
    return (
      <Span
        className='chakra-theme dark'
        ref={ref}
        display='contents'
        color='fg'
        colorPalette='gray'
        colorScheme='dark'
        {...props}
      />
    )
  }
)
