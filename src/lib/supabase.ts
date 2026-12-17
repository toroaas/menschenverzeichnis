import { createClient } from '@supabase/supabase-js';

/**
 * Öffentliche Supabase-Konfiguration.
 * Der Publishable Key ist für den Browser gedacht. Alle Daten sind durch
 * Login und Row Level Security geschützt.
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://uakioxhypckbhnqciury.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_l7DW-t3gQLEBrarLMvCuQw_esfmVRpw';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
