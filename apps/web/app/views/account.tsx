import { useState } from 'react'
import { AuthPage } from '@/components/auth'
import { toaster } from '@/components/ui'
import { authClient } from '@/lib/authClient'
import { hasTier, normalizeTier, type Tier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { getSession } from '@/lib/session.server'
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Heading,
  Icon,
  Link,
  Stack,
  Text
} from '@chakra-ui/react'
import {
  LuCreditCard,
  LuFileSpreadsheet,
  LuLogOut,
  LuPuzzle
} from 'react-icons/lu'
import { redirect, useNavigate, type MetaFunction } from 'react-router'

import type { Route } from './+types/account'

export const meta: MetaFunction = () => [{ title: 'Your account — GeoSwap' }]

const tierLabels: Record<Tier, string> = {
  free: 'Free',
  pro: 'Pro',
  team: 'Team'
}

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.cloudflare.env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  const session = await getSession(request, context.cloudflare.env)

  if (!session) {
    throw redirect('/login')
  }

  const tier = normalizeTier(session.user.tier)

  return {
    user: {
      email: session.user.email,
      name: session.user.name,
      tier
    },
    canUseBulk: hasTier(tier, 'pro')
  }
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate()
  const { refetch: refetchSession } = authClient.useSession()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const signOut = async () => {
    setIsSigningOut(true)

    try {
      const result = await authClient.signOut()

      if (result.error) {
        throw new Error(result.error.message)
      }

      await refetchSession()
      navigate('/', { replace: true })
    } catch {
      toaster.create({
        type: 'error',
        title: 'Could not sign out',
        description: 'Please try again.'
      })
      setIsSigningOut(false)
    }
  }

  return (
    <AuthPage
      title='Your account'
      description='Manage your GeoSwap profile and connected products.'
    >
      <Stack gap={6}>
        <Box>
          <Text color='fg.muted' fontSize='sm'>
            Signed in as
          </Text>
          <Heading as='h2' marginTop={1} size='md'>
            {loaderData.user.name}
          </Heading>
          <Text color='fg.muted'>{loaderData.user.email}</Text>
        </Box>

        <Card.Root variant='subtle'>
          <Card.Body gap={4}>
            <Box>
              <Heading as='h2' size='sm'>
                Bulk conversion
              </Heading>
              <Text color='fg.muted' fontSize='sm'>
                {loaderData.canUseBulk
                  ? 'Convert a CSV or GeoJSON file of up to 10,000 coordinates.'
                  : 'Preview the first GeoSwap Pro workflow for CSV and GeoJSON files.'}
              </Text>
            </Box>
            <Button justifyContent='flex-start' asChild variant='outline'>
              <Link href='/bulk'>
                <Icon>
                  <LuFileSpreadsheet />
                </Icon>
                {loaderData.canUseBulk
                  ? 'Open bulk conversion'
                  : 'View bulk conversion'}
              </Link>
            </Button>
          </Card.Body>
        </Card.Root>

        <Card.Root variant='subtle'>
          <Card.Body gap={4}>
            <Flex alignItems='center' justifyContent='space-between' gap={3}>
              <Box>
                <Heading as='h2' size='sm'>
                  Subscription
                </Heading>
                <Text color='fg.muted' fontSize='sm'>
                  {loaderData.user.tier === 'free'
                    ? 'Pro subscriptions are not available yet.'
                    : 'Your beta access is active.'}
                </Text>
              </Box>
              <Badge
                colorPalette={loaderData.user.tier === 'free' ? 'gray' : 'lime'}
                variant='subtle'
              >
                {tierLabels[loaderData.user.tier]}
              </Badge>
            </Flex>
            <Button justifyContent='flex-start' disabled variant='outline'>
              <Icon>
                <LuCreditCard />
              </Icon>
              Billing portal — coming soon
            </Button>
          </Card.Body>
        </Card.Root>

        <Card.Root variant='subtle'>
          <Card.Body gap={4}>
            <Box>
              <Heading as='h2' size='sm'>
                Browser extension
              </Heading>
              <Text color='fg.muted' fontSize='sm'>
                Account linking will be available with the extension auth flow.
              </Text>
            </Box>
            <Button justifyContent='flex-start' disabled variant='outline'>
              <Icon>
                <LuPuzzle />
              </Icon>
              Connect extension — coming soon
            </Button>
          </Card.Body>
        </Card.Root>

        <Button loading={isSigningOut} onClick={signOut} variant='ghost'>
          <Icon>
            <LuLogOut />
          </Icon>
          Sign out
        </Button>
      </Stack>
    </AuthPage>
  )
}
