import { DebugDrawer } from '@/components/debugDrawer'
import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'

function App() {
  return (
    <ThemeProvider>
      {/* <DebugDrawer /> */}
      <AppRoutes />
    </ThemeProvider>
  )
}

export default App
