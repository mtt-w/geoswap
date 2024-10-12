import { DebugDrawer } from '@/components'
import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'
import { storageLocal, watchStorageChanges } from '@/utils/storage'

import { useStorage } from '@plasmohq/storage/hook'

function IndexPopup() {
  watchStorageChanges()
  return (
    <ThemeProvider>
      <DebugDrawer />
      <AppRoutes />
    </ThemeProvider>
  )
}

export default IndexPopup
