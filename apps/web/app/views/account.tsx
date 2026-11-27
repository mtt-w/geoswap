import {
  AppCard,
  AppCardHeader,
  AppShell,
  ComingSoonBadge,
  PlanBadge,
  useSignOut
} from '@/components/app'
import {
  ExtensionInstallButton,
  getPreferredExtensionStore
} from '@/components/landing'
import { requireAppUser } from '@/lib/appUser.server'
import { Button, Card, DataList, SimpleGrid } from '@chakra-ui/react'
import {
  LuCreditCard,
  LuGem,
  LuLogOut,
  LuPuzzle,
  LuUserRound
} from 'react-icons/lu'
import { Link, type MetaFunction } from 'react-router'

import type { Route } from './+types/account'

export const meta: MetaFunction = () => [{ title: 'Your account — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    user: await requireAppUser(request, context.cloudflare.env),
    preferredStore: getPreferredExtensionStore(
      request.headers.get('user-agent')
    )
  }
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const { user, preferredStore } = loaderData
  const { isSigningOut, signOut } = useSignOut()
  const isFree = user.tier === 'free'

  return (
    <AppShell
      description='Your GeoSwap profile, plan, and connected products.'
      title='Account'
      user={user}
    >
      <SimpleGrid gap={{ base: 6, md: 8 }} columns={{ base: 1, xl: 3 }}>
        <AppCard gridColumn={{ xl: 'span 3' }}>
          <AppCardHeader
            description='The name and email on your GeoSwap account.'
            icon={LuUserRound}
            title='Profile'
          />
          <Card.Body>
            <DataList.Root
              flexDirection={{ base: 'column', sm: 'row' }}
              columnGap={16}
              orientation='vertical'
              size='md'
            >
              <DataList.Item>
                <DataList.ItemLabel>Name</DataList.ItemLabel>
                <DataList.ItemValue>{user.name}</DataList.ItemValue>
              </DataList.Item>
              <DataList.Item>
                <DataList.ItemLabel>Email</DataList.ItemLabel>
                <DataList.ItemValue wordBreak='break-all'>
                  {user.email}
                </DataList.ItemValue>
              </DataList.Item>
            </DataList.Root>
          </Card.Body>
          <Card.Footer>
            <Button
              loading={isSigningOut}
              onClick={signOut}
              size='sm'
              variant='outline'
            >
              <LuLogOut />
              Sign out
            </Button>
          </Card.Footer>
        </AppCard>

        <AppCard>
          <AppCardHeader
            badge={<PlanBadge tier={user.tier} />}
            description={
              isFree
                ? 'You’re on the Free plan. Pro subscriptions aren’t available yet.'
                : 'Your Pro beta access is active.'
            }
            icon={LuGem}
            title='Plan'
          />
          <Card.Footer marginTop='auto' paddingTop={6}>
            <Button asChild size='sm' variant='outline'>
              <Link to='/bulk'>
                {isFree ? 'See what Pro includes' : 'Open bulk conversion'}
              </Link>
            </Button>
          </Card.Footer>
        </AppCard>

        <AppCard>
          <AppCardHeader
            badge={<ComingSoonBadge />}
            description='Payment details and invoices will be managed here once subscriptions launch.'
            icon={LuCreditCard}
            title='Billing'
          />
          <Card.Footer marginTop='auto' paddingTop={6}>
            <Button disabled size='sm' variant='ghost'>
              <LuCreditCard />
              Manage billing
            </Button>
          </Card.Footer>
        </AppCard>

        <AppCard>
          <AppCardHeader
            badge={<ComingSoonBadge />}
            description='Link the GeoSwap extension to this account to sync your settings and lookups.'
            icon={LuPuzzle}
            title='Browser extension'
          />
          <Card.Footer flexWrap='wrap' marginTop='auto' paddingTop={6}>
            <ExtensionInstallButton
              size='sm'
              store={preferredStore}
              variant='outline'
            />
            <Button disabled size='sm' variant='ghost'>
              <LuPuzzle />
              Connect extension
            </Button>
          </Card.Footer>
        </AppCard>
      </SimpleGrid>
    </AppShell>
  )
}
