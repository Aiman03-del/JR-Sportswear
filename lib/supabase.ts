import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when both Supabase env vars are set (Vercel env / .env.local). */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Returns the shared Supabase client, or null when env vars are missing.
 * The site must build and run without Supabase configured — callers
 * handle null by showing an empty catalogue / a clear admin notice.
 */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  // Browser client from @supabase/ssr: session lives in cookies so
  // middleware.ts can verify /admin and /account on the server.
  if (!client) client = createBrowserClient(url as string, anonKey as string);
  return client;
}

export const SUPABASE_NOT_CONFIGURED =
  "Supabase is not connected yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see README), then redeploy.";
