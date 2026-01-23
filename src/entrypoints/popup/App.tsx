import { DebugDrawer } from '@/components/debugDrawer'
import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'

import '@/utils/clearStorage' // Make clearStoredCoordinates() available in console

function App() {
  return (
    <ThemeProvider>
      <DebugDrawer />
      <AppRoutes />
    </ThemeProvider>
  )
}

export default App
