import "server-only";
import { getServiceSupabase } from "@/lib/supabase/service";

/**
 * Fixed-window rate limit stored in Postgres (works across serverless instances).
 * Returns true when the request is allowed. Fails open (logs) if the DB is down,
 * because the booking engine itself still enforces every business rule.
 */
export async function rateLimit(key: string, windowSeconds: number, max: number): Promise<boolean> {
  try {
    const { data, error } = await getServiceSupabase().rpc("rate_limit_hit", {
      p_key: key,
      p_window_seconds: windowSeconds,
      p_max: max,
    });
    if (error) throw error;
    return data === true;
  } catch (e) {
    console.error("[rate-limit]", e);
    return true;
  }
}
