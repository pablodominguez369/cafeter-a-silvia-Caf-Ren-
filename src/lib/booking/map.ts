import type { PublicReservation } from "@/lib/types";

/** Raw `public.reservations` row (as returned by PostgREST) mapped to the shape used by the app. */
export type ReservationRow = {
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
  locale: PublicReservation["locale"];
  status: PublicReservation["status"];
  source: PublicReservation["source"];
  created_at: string;
};

export function toPublicReservation(row: ReservationRow): PublicReservation {
  return {
    id: row.id,
    code: row.code,
    date: row.reservation_date,
    start_time: row.start_time.slice(0, 5),
    end_time: row.end_time.slice(0, 5),
    party_size: row.party_size,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    notes: row.notes,
    locale: row.locale,
    status: row.status,
    source: row.source,
    created_at: row.created_at,
  };
}
