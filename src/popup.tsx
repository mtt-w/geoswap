import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'
import { watchStorageChanges } from '@/utils/storage'
import { MemoryRouter } from 'react-router-dom'

function IndexPopup() {
  watchStorageChanges()
  return (
    <ThemeProvider>
      <MemoryRouter>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>
  )
}

export default IndexPopup
