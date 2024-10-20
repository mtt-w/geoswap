import { AppWrapper } from '@/components/layout'
import { Home, Pro, Results, Settings } from '@/router/views'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

export const AppRoutes = () => {
  return (
    <MemoryRouter>
      <Routes>
        <Route path='/' element={<AppWrapper />}>
          <Route index element={<Home />} />
          <Route path='/results' element={<Results />} />
          <Route path='/pro' element={<Pro />} />
          <Route path='/settings' element={<Settings />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}
