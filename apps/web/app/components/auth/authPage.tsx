import type { ReactNode } from 'react'
import { DitherBackdrop } from '@/components/landing/ditherBackdrop'
import { ColorModeButton, Logo } from '@/components/ui'
import { Box, Flex, Heading, Link, Stack, Text } from '@chakra-ui/react'
import { href, Link as RouterLink } from 'react-router'

interface AuthPageProps {
  children: ReactNode
  description: string
  footer?: ReactNode
  title: string
}

// The public site's look for sign-in and account recovery: a slim version of
// the landing nav, the hero's dither fading down from it, and the form in a
// hairline panel under a left-aligned heading.
const AuthPage = ({ children, description, footer, title }: AuthPageProps) => (
  <Flex flexDirection='column' minHeight='100svh' background='bg.page'>
    <Box as='header' borderColor='border' borderBottomWidth={1}>
      <Flex
        alignItems='center'
        justifyContent='space-between'
        maxWidth='1280px'
        height='64px'
        marginX='auto'
        paddingX={6}
      >
        <Link display='flex' color='fg' asChild>
          <RouterLink aria-label='GeoSwap home' to={href('/')}>
            <Logo width='156px' height='auto' aria-hidden />
          </RouterLink>
        </Link>
        <ColorModeButton
          borderColor='border'
          rounded='md'
          size='sm'
          variant='outline'
        />
      </Flex>
    </Box>

    <Box as='main' position='relative' flex='1'>
      <DitherBackdrop densest='top' />
      <Stack
        position='relative'
        gap={6}
        maxWidth='432px'
        marginX='auto'
        paddingX={6}
        paddingY={{ base: 12, md: 20 }}
      >
        <Stack gap={2}>
          <Heading
            as='h1'
            fontSize={{ base: '28px', md: '32px' }}
            fontWeight='semibold'
            lineHeight='1.1'
            letterSpacing='-0.03em'
          >
            {title}
          </Heading>
          <Text color='fg.muted'>{description}</Text>
        </Stack>
        <Box
          padding={{ base: 5, md: 6 }}
          background='bg.page'
          borderWidth={1}
          borderColor='border'
          rounded='xl'
        >
          {children}
        </Box>
        {footer ? (
          <Text color='fg.muted' fontSize='sm'>
            {footer}
          </Text>
        ) : null}
      </Stack>
    </Box>
  </Flex>
)

export { AuthPage }
