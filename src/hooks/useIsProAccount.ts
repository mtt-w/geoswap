import { normalizeUserSettings } from '@/utils/settings'
import { storeUserSettings } from '@/utils/storage'

import { useStorage } from './useStorage'

// Define the User type (you can modify this based on your data structure)
interface User {
  name?: string
  isPro?: boolean
}

const useIsProAccount = (user?: User | null): boolean => {
  const { value: storedSettings } = useStorage(storeUserSettings)
  const settings = normalizeUserSettings(storedSettings)

  if (user && typeof user.isPro === 'boolean') {
    return user.isPro
  }

  return import.meta.env.DEV ? settings.enableProMode : false
}

export default useIsProAccount
