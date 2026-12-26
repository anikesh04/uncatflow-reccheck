import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "@/lib/env";
import type { Database } from "@/types/database.types";

/**
 * Stateless anonymous Supabase client with no session cookies.
 * Used exclusively by /portal/[token] to execute SECURITY DEFINER RPCs
 * strictly as the `anon` role.
 */
export function createAnonClient() {
  const config = getPublicSupabaseConfig();
  if (!config) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY on the server.",
    );
  }

  return createSupabaseClient<Database>(config.url, config.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
