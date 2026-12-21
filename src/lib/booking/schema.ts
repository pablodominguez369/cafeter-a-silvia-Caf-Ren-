import { z } from "zod";
import { locales } from "@/i18n/routing";

/** Normalises a phone number to "+<digits>" or "<digits>" (6–15 digits). */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const plus = trimmed.startsWith("+") || trimmed.startsWith("00");
  const digits = trimmed.replace(/^00/, "").replace(/\D/g, "");
  return (plus ? "+" : "") + digits;
}

export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invalid_date");
export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "invalid_time");

export const phoneSchema = z
  .string()
  .trim()
  .min(6, "invalidPhone")
  .max(25, "invalidPhone")
  .transform(normalizePhone)
  .refine((v) => /^\+?\d{6,15}$/.test(v), "invalidPhone");

export const createReservationSchema = z.object({
  date: dateString,
  time: timeString,
  party: z.coerce.number().int().min(1).max(100),
  name: z.string().trim().min(2, "invalidName").max(120, "invalidName"),
  email: z.string().trim().toLowerCase().max(254, "invalidEmail").pipe(z.email("invalidEmail")),
  phone: phoneSchema,
  notes: z.string().trim().max(500).optional().default(""),
  privacy: z.literal(true, { error: "privacy" }),
  locale: z.enum(locales),
  idempotencyKey: z.uuid(),
  // Anti-spam: honeypot must stay empty, and the form must have been open > 2 s.
  website: z.string().max(0).optional().default(""),
  startedAt: z.coerce.number().int().positive(),
});

export type CreateReservationInput = z.input<typeof createReservationSchema>;

export const slotsQuerySchema = z.object({
  date: dateString,
  party: z.coerce.number().int().min(1).max(100),
});

export const tokenSchema = z.string().min(40).max(200).regex(/^[A-Za-z0-9_-]+$/);

export const modifyReservationSchema = z.object({
  token: tokenSchema,
  date: dateString,
  time: timeString,
  party: z.coerce.number().int().min(1).max(100),
  locale: z.enum(locales),
});

/** Error codes returned by the booking engine (database). */
export const bookingErrorCodes = [
  "booking_disabled",
  "invalid_party_size",
  "too_soon",
  "too_far",
  "closed",
  "outside_hours",
  "blocked",
  "full",
  "duplicate",
  "not_found",
  "too_late",
  "already_cancelled",
] as const;

export type BookingErrorCode = (typeof bookingErrorCodes)[number] | "rate_limited" | "spam" | "generic" | "validation";
