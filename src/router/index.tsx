import { AppWrapper } from '@/router/layouts'
import { Home, Pro, Results, Settings } from '@/router/routes'
import { Route, Routes } from 'react-router-dom'

export const AppRoutes = () => (
  <Routes>
    <Route path='/' element={<AppWrapper />}>
      <Route index element={<Home />} />
      <Route path='/results' element={<Results />} />
      <Route path='/pro' element={<Pro />} />
      <Route path='/settings' element={<Settings />} />
    </Route>
  </Routes>
)
