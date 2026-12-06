import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function sanitizeUrl(url: string): string {
  if (!url) return '';
  return url.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

export function getSupabaseCredentials(): { url: string; key: string } {
  // 1. Env variables
  const envUrl = sanitizeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL || '');
  const envKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

  if (envUrl && envKey) {
    return { url: envUrl, key: envKey };
  }

  // 2. Client-side localStorage fallback for easy testing in browser
  if (typeof window !== 'undefined') {
    const localUrl = sanitizeUrl(localStorage.getItem('salke_supabase_url') || '');
    const localKey = (localStorage.getItem('salke_supabase_key') || '').trim();
    if (localUrl && localKey) {
      return { url: localUrl, key: localKey };
    }
  }

  return { url: '', key: '' };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseCredentials();
  return Boolean(url && key && url.startsWith('http') && key.length > 20);
}

export function getSupabase(): SupabaseClient | null {
  const { url, key } = getSupabaseCredentials();
  if (!url || !key) return null;

  if (!cachedClient) {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

export function resetSupabaseClient() {
  cachedClient = null;
}
