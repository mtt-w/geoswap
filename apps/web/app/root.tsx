import { AppWrapper } from '@/components/layout'
import { NotFoundPage } from '@/components/notFound'
import { Provider as ThemeProvider } from '@/components/ui'
import { routeErrorMessage } from '@/lib/routeError'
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
        <link
          rel='icon'
          type='image/png'
          href='/favicon-96x96.png'
          sizes='96x96'
        />
        <link rel='icon' type='image/svg+xml' href='/favicon.svg' />
        <link rel='shortcut icon' href='/favicon.ico' />
        <link
          rel='apple-touch-icon'
          sizes='180x180'
          href='/apple-touch-icon.png'
        />
        <meta name='apple-mobile-web-app-title' content='GeoSwap' />
        <link rel='manifest' href='/site.webmanifest' />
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
  // Unmatched URLs and hidden routes both land here as 404s.
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />
  }

  let title = 'Something went wrong'
  let message = 'The page could not be loaded.'

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`
    message = routeErrorMessage(error.data, message)
  } else if (error instanceof Error) {
    message = error.message
  }

  return (
    <Box as='main' padding={6}>
      <Text color='blue.fg' fontWeight='bold' textTransform='uppercase'>
        GeoSwap
      </Text>
      <Heading as='h1' marginTop={3} size='2xl'>
        {title}
      </Heading>
      <Text marginTop={4} color='fg.muted'>
        {message}
      </Text>
    </Box>
  )
}
