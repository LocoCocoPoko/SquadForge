import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Only the public project URL and publishable key are ever supplied to Vite.
function configuredClient() {
  if (!url || !key?.startsWith('sb_publishable_')) return null;
  try {
    return createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch {
    return null;
  }
}

export const supabase = configuredClient();

export const defaultWorkspaceMode =
  supabase && import.meta.env.VITE_SQUADFORGE_DEFAULT_MODE !== 'demo'
    ? 'live'
    : 'demo';
