import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config, isLive } from './config';

export const supabase: SupabaseClient | null = isLive
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

export function db(): SupabaseClient {
  if (!supabase) throw new Error('No database is configured.');
  return supabase;
}
