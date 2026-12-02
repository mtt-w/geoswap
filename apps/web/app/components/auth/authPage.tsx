import type { ReactNode } from 'react'
import { ColorModeButton, Logo } from '@/components/ui'
import {
  Box,
  Card,
  Container,
  Flex,
  Heading,
  Link,
  Stack,
  Text,
  type ContainerProps
} from '@chakra-ui/react'
import { href, Link as RouterLink } from 'react-router'

interface AuthPageProps {
  children: ReactNode
  description: string
  footer?: ReactNode
  maxWidth?: ContainerProps['maxWidth']
  title: string
}

const AuthPage = ({
  children,
  description,
  footer,
  maxWidth = 'md',
  title
}: AuthPageProps) => (
  <Box minHeight='100svh' background='bg.muted'>
    <Flex
      as='header'
      alignItems='center'
      justifyContent='space-between'
      maxWidth='1080px'
      marginX='auto'
      paddingX={{ base: 4, md: 6 }}
      paddingY={4}
    >
      <Link display='flex' color='fg' asChild>
        <RouterLink aria-label='GeoSwap home' to={href('/')}>
          <Logo height='26px' width='auto' />
        </RouterLink>
      </Link>
      <ColorModeButton rounded='md' />
    </Flex>

    <Container
      as='main'
      maxWidth={maxWidth}
      paddingX={4}
      paddingY={{ base: 8, md: 16 }}
    >
      <Card.Root borderWidth='1px' shadow='sm' rounded='2xl'>
        <Card.Header padding={{ base: 6, md: 8 }} paddingBottom={0}>
          <Stack gap={2} textAlign='center'>
            <Heading as='h1' size='2xl'>
              {title}
            </Heading>
            <Text color='fg.muted'>{description}</Text>
          </Stack>
        </Card.Header>
        <Card.Body padding={{ base: 6, md: 8 }}>{children}</Card.Body>
        {footer ? (
          <Card.Footer
            justifyContent='center'
            paddingX={{ base: 6, md: 8 }}
            paddingTop={0}
            paddingBottom={{ base: 6, md: 8 }}
          >
            {footer}
          </Card.Footer>
        ) : null}
      </Card.Root>
    </Container>
  </Box>
)

export { AuthPage }
