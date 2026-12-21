"use server";

import { getServiceSupabase } from "@/lib/supabase/service";
import { getClientIpHash } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rate-limit";
import {
  bookingErrorCodes,
  createReservationSchema,
  modifyReservationSchema,
  slotsQuerySchema,
  tokenSchema,
  type BookingErrorCode,
} from "@/lib/booking/schema";
import { encryptToken, generateManageToken } from "@/lib/booking/token";
import { manageUrlFor, notifyReservation, type NotificationSummary } from "@/lib/notifications";
import type { PublicReservation } from "@/lib/types";

type Fail = { ok: false; error: BookingErrorCode; fields?: Record<string, string> };

/** True only when the customer email was actually accepted by the provider. */
function customerEmailSent(summary: NotificationSummary): boolean {
  return summary.some((n) => n.channel === "email" && n.recipient === "customer" && n.status === "sent");
}

function dbError(code: unknown): BookingErrorCode {
  return (bookingErrorCodes as readonly string[]).includes(String(code)) ? (code as BookingErrorCode) : "generic";
}

// -----------------------------------------------------------------------------
// Available times for a date
// -----------------------------------------------------------------------------
export async function getAvailableSlots(
  input: { date: string; party: number },
): Promise<{ ok: true; slots: { time: string; available: boolean }[] } | Fail> {
  const parsed = slotsQuerySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "validation" };

  const ip = await getClientIpHash();
  if (!(await rateLimit(`slots:${ip}`, 60, 60))) return { ok: false, error: "rate_limited" };

  const { data, error } = await getServiceSupabase().rpc("get_available_slots", {
    p_date: parsed.data.date,
    p_party: parsed.data.party,
  });
  if (error) {
    console.error("[booking] slots", error.message);
    return { ok: false, error: "generic" };
  }
  const rows = (data ?? []) as { slot_time: string; available: boolean; reason: string | null }[];
  // Disabled booking or invalid party size => the whole day is unavailable.
  const blocking = rows.find((r) => r.reason === "booking_disabled" || r.reason === "invalid_party_size");
  if (blocking) return { ok: false, error: dbError(blocking.reason) };

  return { ok: true, slots: rows.map((r) => ({ time: r.slot_time.slice(0, 5), available: r.available })) };
}

// -----------------------------------------------------------------------------
// Create a reservation
// -----------------------------------------------------------------------------
export type CreateReservationResult =
  | {
      ok: true;
      replayed: boolean;
      reservation: Pick<PublicReservation, "code" | "status" | "date" | "start_time" | "party_size" | "customer_email">;
      manageUrl: string | null;
      emailSent: boolean;
    }
  | Fail;

export async function createReservation(raw: unknown): Promise<CreateReservationResult> {
  const parsed = createReservationSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (key === "website") return { ok: false, error: "spam" };
      fields[key] ??= issue.message;
    }
    return { ok: false, error: "validation", fields };
  }
  const input = parsed.data;

  // Time trap: real people need more than 2 seconds to fill the form.
  if (Date.now() - input.startedAt < 2000) return { ok: false, error: "spam" };

  const ip = await getClientIpHash();
  const [ipOk, emailOk] = await Promise.all([
    rateLimit(`book:ip:${ip}`, 600, 6),
    rateLimit(`book:email:${input.email}`, 3600, 4),
  ]);
  if (!ipOk || !emailOk) return { ok: false, error: "rate_limited" };

  const token = generateManageToken();
  const { data, error } = await getServiceSupabase().rpc("create_reservation", {
    p_date: input.date,
    p_time: input.time,
    p_party: input.party,
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_notes: input.notes,
    p_locale: input.locale,
    p_idempotency_key: input.idempotencyKey,
    p_token: token,
    p_token_ciphertext: encryptToken(token),
    p_ip_hash: ip,
    p_source: "web",
  });

  if (error) {
    console.error("[booking] create", error.message);
    return { ok: false, error: "generic" };
  }
  const result = data as { ok: boolean; error?: string; replayed?: boolean; reservation?: PublicReservation };
  if (!result.ok || !result.reservation) return { ok: false, error: dbError(result.error) };

  const r = result.reservation;
  const emailSent = result.replayed ? false : customerEmailSent(await notifyReservation("created", r, { token }));

  return {
    ok: true,
    replayed: Boolean(result.replayed),
    reservation: {
      code: r.code,
      status: r.status,
      date: r.date,
      start_time: r.start_time,
      party_size: r.party_size,
      customer_email: r.customer_email,
    },
    // The token is only shown to the browser that created the booking (never on replays).
    manageUrl: result.replayed ? null : manageUrlFor(input.locale, token),
    emailSent,
  };
}

// -----------------------------------------------------------------------------
// Self-service through the secret token
// -----------------------------------------------------------------------------
type ManageResult = { ok: true; reservation: PublicReservation; emailSent: boolean } | Fail;

export async function cancelReservation(token: string): Promise<ManageResult> {
  if (!tokenSchema.safeParse(token).success) return { ok: false, error: "not_found" };
  const ip = await getClientIpHash();
  if (!(await rateLimit(`manage:${ip}`, 600, 20))) return { ok: false, error: "rate_limited" };

  const { data, error } = await getServiceSupabase().rpc("cancel_reservation_by_token", { p_token: token });
  if (error) {
    console.error("[booking] cancel", error.message);
    return { ok: false, error: "generic" };
  }
  const result = data as { ok: boolean; error?: string; reservation?: PublicReservation };
  if (!result.ok || !result.reservation) return { ok: false, error: dbError(result.error) };
  const summary = await notifyReservation("cancelled_by_customer", result.reservation, { token });
  return { ok: true, reservation: result.reservation, emailSent: customerEmailSent(summary) };
}

export async function modifyReservation(raw: unknown): Promise<ManageResult> {
  const parsed = modifyReservationSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation" };
  const ip = await getClientIpHash();
  if (!(await rateLimit(`manage:${ip}`, 600, 20))) return { ok: false, error: "rate_limited" };

  const { token, date, time, party } = parsed.data;
  const { data, error } = await getServiceSupabase().rpc("modify_reservation_by_token", {
    p_token: token,
    p_date: date,
    p_time: time,
    p_party: party,
  });
  if (error) {
    console.error("[booking] modify", error.message);
    return { ok: false, error: "generic" };
  }
  const result = data as { ok: boolean; error?: string; reservation?: PublicReservation };
  if (!result.ok || !result.reservation) return { ok: false, error: dbError(result.error) };
  const summary = await notifyReservation("modified_by_customer", result.reservation, { token });
  return { ok: true, reservation: result.reservation, emailSent: customerEmailSent(summary) };
}
