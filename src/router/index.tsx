import { AppWrapper } from '@/router/layouts/AppWrapper'
import { About, Home, Results, Settings } from '@/router/routes'
import { Route, Routes } from 'react-router-dom'

export const AppRoutes = () => (
  <Routes>
    <Route path='/' element={<AppWrapper />}>
      <Route index element={<Home />} />
      <Route path='/results' element={<Results />} />
      <Route path='/about' element={<About />} />
      <Route path='/settings' element={<Settings />} />
    </Route>
  </Routes>
)
