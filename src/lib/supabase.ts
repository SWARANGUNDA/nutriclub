import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.includes('your-project-ref') &&
      !supabaseAnonKey.includes('your-supabase-anon-key'),
  );
}

/** True when explicitly configured for production or built for production without opting into demo mode. */
export function isProductionMode(): boolean {
  const appEnv = import.meta.env.VITE_APP_ENV as string | undefined;
  return appEnv === 'production' || (Boolean(import.meta.env.PROD) && import.meta.env.VITE_ENABLE_DEMO_MODE !== 'true');
}

/**
 * Strict demo mode gate:
 * - ALWAYS false when Supabase is configured.
 * - ALWAYS false in production mode (never silently falls back to synthetic data!).
 * - In local dev/test without Supabase, enabled unless VITE_ENABLE_DEMO_MODE === 'false'.
 */
export function isDemoModeEnabled(): boolean {
  if (isSupabaseConfigured()) return false;
  if (isProductionMode()) return false;
  const flag = import.meta.env.VITE_ENABLE_DEMO_MODE as string | undefined;
  return flag !== 'false';
}

export class BackendNotConfiguredError extends Error {
  constructor(context?: string) {
    super(
      context
        ? `Backend database is not configured for "${context}". Demo fallback is disabled in production mode.`
        : 'Backend database is not configured. Demo fallback is disabled in production mode.',
    );
    this.name = 'BackendNotConfiguredError';
  }
}

/** Call before touching any synthetic in-memory store to guarantee zero silent prod fallback. */
export function assertDemoAllowed(context?: string): void {
  if (!isDemoModeEnabled()) {
    throw new BackendNotConfiguredError(context);
  }
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured() || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
