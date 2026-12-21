import { timingSafeEqual } from "node:crypto";
import { getServiceSupabase } from "@/lib/supabase/service";
import { serverEnv } from "@/lib/env.server";
import { notifyReservation } from "@/lib/notifications";
import { toPublicReservation, type ReservationRow } from "@/lib/booking/map";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = serverEnv.cronSecret;
  if (!secret) return false; // Never run unauthenticated.
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Daily maintenance (Vercel Cron sends `Authorization: Bearer $CRON_SECRET`):
 *  1. Sends reminders for confirmed bookings starting within the configured window.
 *  2. Anonymises personal data of bookings older than 24 months (privacy policy).
 */
export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const supabase = getServiceSupabase();
  const report = { reminders: 0, reminderErrors: 0, anonymised: 0 };

  const { data: due, error } = await supabase.rpc("claim_due_reminders");
  if (error) {
    console.error("[cron] claim reminders", error.message);
  } else {
    for (const row of (due ?? []) as ReservationRow[]) {
      const summary = await notifyReservation("reminder", toPublicReservation(row));
      if (summary.some((n) => n.status === "failed")) report.reminderErrors++;
      else report.reminders++;
    }
  }

  const { data: anonymised, error: anonError } = await supabase.rpc("anonymize_old_reservations", { p_months: 24 });
  if (anonError) console.error("[cron] anonymise", anonError.message);
  else report.anonymised = Number(anonymised ?? 0);

  return Response.json({ ok: true, ...report });
}
