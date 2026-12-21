import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import content from "@/content/business.json";

export interface PublicBookingInfo {
  is_enabled: boolean;
  min_party_size: number;
  max_party_size: number | null;
  max_advance_days: number;
  min_advance_minutes: number;
  cancellation_cutoff_minutes: number;
  open_weekdays: number[];
  closed_dates: string[];
  /**
   * Present only in the design-only preview (no Supabase configured): the form
   * computes times locally from these shifts and never sends anything.
   */
  preview?: { shifts: PreviewShift[] };
}

export interface PreviewShift {
  weekday: number; // ISO 1..7
  starts_at: string; // HH:MM
  last_arrival_at: string; // HH:MM
  interval_minutes: number;
}

const DISABLED: PublicBookingInfo = {
  is_enabled: false,
  min_party_size: 1,
  max_party_size: null,
  max_advance_days: 60,
  min_advance_minutes: 60,
  cancellation_cutoff_minutes: 120,
  open_weekdays: [],
  closed_dates: [],
};

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Booking info for the design-only preview, built from the confirmed data in business.json. */
function previewInfo(): PublicBookingInfo {
  const b = content.booking;
  const shifts: PreviewShift[] = content.opening_hours.map((h) => ({
    weekday: h.weekday,
    starts_at: h.opens_at.slice(0, 5),
    last_arrival_at: toTime(Math.max(toMinutes(h.opens_at), toMinutes(h.closes_at) - b.last_arrival_before_close_minutes)),
    interval_minutes: b.slot_interval_minutes,
  }));
  return {
    is_enabled: b.is_enabled,
    min_party_size: b.min_party_size,
    max_party_size: b.max_party_size,
    max_advance_days: b.max_advance_days,
    min_advance_minutes: b.min_advance_minutes,
    cancellation_cutoff_minutes: b.cancellation_cutoff_minutes,
    open_weekdays: [...new Set(shifts.map((s) => s.weekday))],
    closed_dates: [],
    preview: { shifts },
  };
}

export const getPublicBookingInfo = cache(async (): Promise<PublicBookingInfo> => {
  const supabase = getPublicSupabase();
  if (!supabase) return previewInfo();
  const { data, error } = await supabase.rpc("public_booking_info");
  if (error || !data) {
    if (error) console.error("[booking-info]", error.message);
    return DISABLED;
  }
  return { ...DISABLED, ...(data as PublicBookingInfo) };
});
