import type { ReactNode } from 'react'
import { Footer, LandingNav, type ExtensionStore } from '@/components/landing'
import { Box } from '@chakra-ui/react'

type LegalPageProps = {
  authEnabled: boolean
  preferredStore: ExtensionStore
  children: ReactNode
}

// The public site's nav and footer around a legal page.
const LegalPage = ({
  authEnabled,
  preferredStore,
  children
}: LegalPageProps) => (
  <Box minHeight='100svh' background='bg.page'>
    <LandingNav authEnabled={authEnabled} preferredStore={preferredStore} />
    <Box as='main'>{children}</Box>
    <Footer preferredStore={preferredStore} />
  </Box>
)

export { LegalPage }
