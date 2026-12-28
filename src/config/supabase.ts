import { createClient, processLock } from '@supabase/supabase-js'
import { SUPABASE_STORAGE_KEY, fetchWithTimeout } from './authStorage'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
// The new `sb_publishable_…` API key (SAYSO-817). No fallback to the retired VITE_SUPABASE_ANON_KEY;
// `vite build` refuses a missing or legacy key (build/supabaseKeyGuard.ts).
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabasePublishableKey) {
  console.error('Supabase URL or publishable key is missing. Make sure to set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your .env file.');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    storageKey: SUPABASE_STORAGE_KEY,
    // Uses the Supabase default (plain localStorage), which is synchronous.
    // The previous custom cryptoStorage adapter used async PBKDF2 encryption
    // with a key bundled in the client JS — providing no real security while
    // introducing async-storage race conditions that contributed to spurious
    // session revocations.
    lock: processLock,
  },
  global: { fetch: fetchWithTimeout },
});
