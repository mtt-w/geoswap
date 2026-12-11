import { AppWrapper } from '@/components/layout'
import { Home, Settings } from '@/router/views'
import { MemoryRouter, Route, Routes } from 'react-router'

export const AppRoutes = () => {
  return (
    <MemoryRouter>
      <Routes>
        <Route path='/' element={<AppWrapper />}>
          <Route index element={<Home />} />
          <Route path='/settings' element={<Settings />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}
