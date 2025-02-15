import { createClient } from '@supabase/supabase-js'

import { storeSupabase } from './storage'

const options = {
  auth: {
    storeSupabase,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
}

export const supabaseClient = createClient(
  import.meta.env.WXT_SUPABASE_URL,
  import.meta.env.WXT_SUPABASE_KEY,
  options
)
