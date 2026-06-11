import { AppWrapper } from '@/components/layout'
import { Provider as ThemeProvider } from '@/components/ui'
import { Box, Heading, Text } from '@chakra-ui/react'
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration
} from 'react-router'

import type { Route } from './+types/root'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' suppressHydrationWarning>
      <head>
        <meta charSet='utf-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1' />
        <Meta />
        <Links />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return (
    <AppWrapper>
      <Outlet />
    </AppWrapper>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = 'Something went wrong'
  let message = 'The page could not be loaded.'

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`
    message = error.data
  } else if (error instanceof Error) {
    message = error.message
  }

  return (
    <Box as='main' padding={6}>
      <Text color='blue.fg' fontWeight='bold' textTransform='uppercase'>
        GeoSwap
      </Text>
      <Heading as='h1' size='2xl' marginTop={3}>
        {title}
      </Heading>
      <Text color='fg.muted' marginTop={4}>
        {message}
      </Text>
    </Box>
  )
}
