import { createClient } from '@supabase/supabase-js'

import { Storage } from '@plasmohq/storage'

const storage = new Storage({
  area: 'sync'
})

const options = {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
}

export const supabasePlasmo = createClient(
  import.meta.env.WXT_SUPABASE_URL,
  import.meta.env.WXT_SUPABASE_KEY,
  options
)
