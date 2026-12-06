import { DebugDrawer } from '@/components/debugDrawer'
import { Provider as ThemeProvider } from '@/components/ui'
import { WhatsNewDialog } from '@/components/whatsNew'
import { AppRoutes } from '@/router'

import '@/utils/clearStorage' // Make clearStoredCoordinates() available in console

function App() {
  return (
    <ThemeProvider>
      <DebugDrawer />
      <AppRoutes />
      <WhatsNewDialog />
    </ThemeProvider>
  )
}

export default App
