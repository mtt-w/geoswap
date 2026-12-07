import type { ReactNode } from 'react'
import { Footer, LandingNav, type ExtensionStore } from '@/components/landing'
import { Box } from '@chakra-ui/react'

type DocumentPageProps = {
  authEnabled: boolean
  preferredStore: ExtensionStore
  children: ReactNode
}

// The public site's nav and footer around a document page: the legal pages
// and the changelog.
const DocumentPage = ({
  authEnabled,
  preferredStore,
  children
}: DocumentPageProps) => (
  <Box minHeight='100svh' background='bg.page'>
    <LandingNav authEnabled={authEnabled} preferredStore={preferredStore} />
    <Box as='main'>{children}</Box>
    <Footer authEnabled={authEnabled} preferredStore={preferredStore} />
  </Box>
)

export { DocumentPage }
