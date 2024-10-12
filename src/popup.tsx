import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'
import { storageLocal, watchStorageChanges } from '@/utils/storage'

import { useStorage } from '@plasmohq/storage/hook'

function IndexPopup() {
  watchStorageChanges()
  // storageLocal.watch('submittedRawValue')

  // storageLocal.removeAll().then(console.log)
  return (
    <ThemeProvider>
      <AppRoutes />
    </ThemeProvider>
  )
}

export default IndexPopup
