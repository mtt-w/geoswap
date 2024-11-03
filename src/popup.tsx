import { DebugDrawer } from '@/components'
import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'

function IndexPopup() {
  return (
    <ThemeProvider>
      <DebugDrawer />
      <AppRoutes />
    </ThemeProvider>
  )
}

export default IndexPopup
