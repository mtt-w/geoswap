import type { ReactNode } from 'react'
import { Footer, LandingNav, type ExtensionStore } from '@/components/landing'
import { Box } from '@chakra-ui/react'

type DocumentPageProps = {
  preferredStore: ExtensionStore
  children: ReactNode
}

// The public site's nav and footer around a document page: the legal pages
// and the changelog.
const DocumentPage = ({ preferredStore, children }: DocumentPageProps) => (
  <Box minHeight='100svh' background='bg.page'>
    <LandingNav preferredStore={preferredStore} />
    <Box as='main'>{children}</Box>
    <Footer preferredStore={preferredStore} />
  </Box>
)

export { DocumentPage }
