import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

let client: SupabaseClient | null = null;

/**
 * Privileged client (secret key). Bypasses RLS: use ONLY in server code for the
 * booking engine, notifications and cron jobs. Never expose it to the browser.
 */
export function getServiceSupabase(): SupabaseClient {
  if (!publicEnv.supabaseUrl || !serverEnv.supabaseSecretKey) {
    throw new Error("Supabase service client is not configured (SUPABASE_SECRET_KEY).");
  }
  if (!client) {
    client = createClient(publicEnv.supabaseUrl, serverEnv.supabaseSecretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
