import { AppWrapper } from '@/components/layout'
import { Home, Pro, Results, Settings } from '@/router/views'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { useStorage } from '@plasmohq/storage/hook'

export const AppRoutes = () => {
  const [inputRaw, _ir, { isLoading: rawHydrated }] = useStorage('inputRaw')
  const [inputTrim, _it, { isLoading: trimHydrated }] = useStorage('inputTrim')
  const [coordinates, _co, { isLoading: coordsHydrated }] =
    useStorage('coordinates')

  return (
    <MemoryRouter initialEntries={['/results']}>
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
