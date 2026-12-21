import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ReservationStatus } from "@/lib/types";
import type { Locale } from "@/i18n/routing";

export type AdminReservation = {
  id: string;
  code: string;
  reservation_date: string;
  start_time: string;
  end_time: string;
  party_size: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string | null;
  admin_notes: string | null;
  locale: Locale;
  status: ReservationStatus;
  source: "web" | "admin";
  created_at: string;
  confirmed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  reminder_sent_at: string | null;
};

export const RESERVATION_COLUMNS =
  "id, code, reservation_date, start_time, end_time, party_size, customer_name, customer_email, customer_phone, notes, admin_notes, locale, status, source, created_at, confirmed_at, cancelled_at, cancelled_by, reminder_sent_at";

/** Groups translation rows by parent id and locale. */
export function byLocale<T extends { locale: string }>(rows: T[] | null | undefined, key: keyof T) {
  const out = new Map<string, Record<string, T>>();
  for (const row of rows ?? []) {
    const id = String(row[key]);
    out.set(id, { ...(out.get(id) ?? {}), [row.locale]: row });
  }
  return out;
}

export async function adminClient() {
  return createSupabaseServerClient();
}
