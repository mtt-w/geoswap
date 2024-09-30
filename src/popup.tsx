import { Provider as ThemeProvider } from '@/components/ui'
import { AppRoutes } from '@/router'
import { MemoryRouter } from 'react-router-dom'

function IndexPopup() {
  return (
    <ThemeProvider>
      <MemoryRouter>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>
  )
}

export default IndexPopup
