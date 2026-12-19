import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '$env/dynamic/private';

export interface BlogPostRow {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  excerpt: string;
  content: string;
  published: boolean;
  title_id?: string;
  excerpt_id?: string;
  content_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AnalyticsEventRow {
  id?: number;
  ts: number;
  path: string;
  ref: string;
  device: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  vid: string;
  created_at?: string;
}

export interface ShipyardMetricRow {
  id: string;
  install_id: string;
  install_type: 'fresh_install' | 'reinstall' | 'worker_install';
  status: 'started' | 'succeeded' | 'failed';
  version: string | null;
  os_id: string | null;
  os_version: string | null;
  arch: string | null;
  step: string | null;
  exit_code: number | null;
  error_message: string | null;
  created_at: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function isSupabaseConfigured(): boolean {
  return Boolean(env.SUPABASE_URL?.trim() && env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

const SUPABASE_TIMEOUT_MS = 4000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeoutSignal = AbortSignal.timeout(SUPABASE_TIMEOUT_MS);
  const signal =
    init?.signal && typeof AbortSignal.any === 'function'
      ? AbortSignal.any([init.signal, timeoutSignal])
      : init?.signal ?? timeoutSignal;

  return fetch(input, { ...init, signal });
};

/**
 * Returns a server-only Supabase client authenticated with the service role key.
 * Returns null when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  const cacheId = `${url}|${key}`;
  if (cachedClient && cachedKey === cacheId) {
    return cachedClient;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    },
    global: {
      fetch: fetchWithTimeout
    }
  });
  cachedKey = cacheId;
  return cachedClient;
}
