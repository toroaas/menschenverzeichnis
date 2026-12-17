import { createClient } from '@supabase/supabase-js';

/**
 * Öffentliche Supabase-Konfiguration der Personen-Datenbank.
 * Der Publishable Key ist für den Browser gedacht. Alle Daten sind durch
 * Login und Row Level Security geschützt.
 */
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ldwackbexwhihbsibdze.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_F-vl0I2xhMRWFsyc1FsmdA_HSE-jTXz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'menschenverzeichnis-auth-v1',
  },
});
