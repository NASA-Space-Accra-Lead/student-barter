import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** True when the operator has wired Supabase into `.env`. */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Server-side client — used by route handlers for auth + admin writes. */
let serverClient: SupabaseClient | null = null;
export function getSupabaseServer(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!serverClient) {
    serverClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY || SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serverClient;
}

/** Browser client — used by the sign-up / sign-in forms when Supabase is live. */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (typeof window === "undefined" || !supabaseConfigured) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

/**
 * Call Supabase Auth with an explicit user access token so RLS applies.
 * Returns null when Supabase is not configured — callers then fall back to
 * the local Postgres credential store.
 */
export async function supabaseUserFromToken(
  token: string,
): Promise<{ id: string; email: string; user_metadata?: Record<string, unknown> } | null> {
  if (!supabaseConfigured || !token) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { id: string; email: string; user_metadata?: Record<string, unknown> };
  return json ?? null;
}
