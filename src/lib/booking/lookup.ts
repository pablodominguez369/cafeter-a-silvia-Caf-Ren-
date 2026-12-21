import "server-only";
import { getServiceSupabase } from "@/lib/supabase/service";
import { tokenSchema } from "./schema";
import type { PublicReservation } from "@/lib/types";

export type TokenLookup =
  | { ok: true; reservation: PublicReservation; canChange: boolean }
  | { ok: false; error: "not_found" | "generic" };

export async function getReservationByToken(token: string | undefined): Promise<TokenLookup> {
  if (!token || !tokenSchema.safeParse(token).success) return { ok: false, error: "not_found" };
  const { data, error } = await getServiceSupabase().rpc("get_reservation_by_token", { p_token: token });
  if (error) {
    console.error("[booking] lookup", error.message);
    return { ok: false, error: "generic" };
  }
  const result = data as { ok: boolean; reservation?: PublicReservation; can_change?: boolean };
  if (!result.ok || !result.reservation) return { ok: false, error: "not_found" };
  return { ok: true, reservation: result.reservation, canChange: Boolean(result.can_change) };
}
