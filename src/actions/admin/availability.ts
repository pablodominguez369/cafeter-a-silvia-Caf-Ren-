"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminForAction } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import {
  DENIED,
  checkbox,
  dateField,
  fail,
  formObject,
  intField,
  ok,
  optionalInt,
  optionalText,
  timeField,
  zodErrors,
  type FormState,
} from "@/lib/admin/form";
import { normalizePhone } from "@/lib/booking/schema";

function done(message?: string) {
  revalidatePublicSite();
  revalidatePath("/admin", "layout");
  return ok(message);
}

function dbFail(error: { message: string; code?: string }) {
  console.error("[admin] availability", error.message);
  if (error.code === "23505") return fail("Ya existe un registro igual.");
  if (error.code === "23514") return fail("Algún valor no es válido (revisa horas y límites).");
  if (error.code === "42501") return DENIED;
  return fail("No se ha podido guardar.");
}

// -----------------------------------------------------------------------------
// Booking settings (owner)
// -----------------------------------------------------------------------------
const settingsSchema = z
  .object({
    is_enabled: checkbox,
    auto_confirm: checkbox,
    duration_minutes: optionalInt(15, 480),
    min_party_size: intField(1, 50),
    max_party_size: optionalInt(1, 200),
    min_advance_minutes: intField(0, 10080),
    max_advance_days: intField(1, 365),
    cancellation_cutoff_minutes: intField(0, 10080),
    reminder_hours_before: intField(1, 168),
    send_reminders: checkbox,
    owner_notification_email: z.union([z.literal(""), z.email("Correo no válido.")]).transform((v) => v || null),
    owner_notification_whatsapp: z
      .string()
      .transform((v) => (v.trim() ? normalizePhone(v) : ""))
      .pipe(z.union([z.literal(""), z.string().regex(/^\+?[0-9]{6,15}$/, "Teléfono no válido.")]))
      .transform((v) => v || null),
    notify_owner_email: checkbox,
    notify_owner_whatsapp: checkbox,
    notify_customer_email: checkbox,
    notify_customer_whatsapp: checkbox,
  })
  .refine((v) => v.max_party_size === null || v.max_party_size >= v.min_party_size, {
    path: ["max_party_size"],
    message: "Debe ser mayor o igual que el mínimo.",
  })
  .refine((v) => !v.is_enabled || v.duration_minutes !== null, {
    path: ["duration_minutes"],
    message: "Indica la duración para poder activar las reservas.",
  });

export async function saveBookingSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = settingsSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const supabase = await adminClient();
  const { error } = await supabase.from("booking_settings").update(parsed.data).eq("id", 1);
  if (error) return dbFail(error);
  return done();
}

// -----------------------------------------------------------------------------
// Service shifts (owner)
// -----------------------------------------------------------------------------
const shiftSchema = z
  .object({
    name: z.string().trim().min(1, "Pon un nombre (p. ej. Desayunos).").max(60),
    starts_at: timeField,
    last_arrival_at: timeField,
    slot_interval_minutes: z.coerce
      .number()
      .refine((n) => [15, 20, 30, 45, 60, 90, 120].includes(n), "Intervalo no válido."),
    capacity: intField(1, 1000),
  })
  .refine((v) => v.last_arrival_at >= v.starts_at, { path: ["last_arrival_at"], message: "Debe ser posterior al inicio." });

export async function addShift(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = shiftSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const weekdays = formData
    .getAll("weekday")
    .map(Number)
    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  if (weekdays.length === 0) return fail("Marca al menos un día de la semana.", { weekday: "Marca al menos un día." });
  const supabase = await adminClient();
  const { error } = await supabase.from("service_shifts").insert(weekdays.map((weekday) => ({ ...parsed.data, weekday, is_active: true })));
  if (error) return dbFail(error);
  return done(`Turno añadido a ${weekdays.length} día(s).`);
}

const idSchema = z.object({ id: z.uuid() });

export async function toggleShift(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = idSchema.extend({ is_active: checkbox }).safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("service_shifts").update({ is_active: parsed.data.is_active }).eq("id", parsed.data.id);
  if (error) return dbFail(error);
  return done(parsed.data.is_active ? "Turno activado." : "Turno desactivado.");
}

export async function deleteShift(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = idSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("service_shifts").delete().eq("id", parsed.data.id);
  if (error) return dbFail(error);
  return done("Turno eliminado. Las reservas existentes no se modifican.");
}

// -----------------------------------------------------------------------------
// Opening hours shown on the website (owner)
// -----------------------------------------------------------------------------
const hoursSchema = z
  .object({ opens_at: timeField, closes_at: timeField })
  .refine((v) => v.closes_at > v.opens_at, { path: ["closes_at"], message: "Debe ser posterior a la apertura." });

export async function addOpeningHours(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = hoursSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa las horas.", zodErrors(parsed.error));
  const weekdays = formData
    .getAll("weekday")
    .map(Number)
    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  if (weekdays.length === 0) return fail("Marca al menos un día de la semana.", { weekday: "Marca al menos un día." });
  const supabase = await adminClient();
  const { error } = await supabase.from("opening_hours").insert(weekdays.map((weekday) => ({ ...parsed.data, weekday })));
  if (error) return dbFail(error);
  return done("Horario añadido.");
}

export async function deleteOpeningHours(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = idSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("opening_hours").delete().eq("id", parsed.data.id);
  if (error) return dbFail(error);
  return done("Horario eliminado.");
}

// -----------------------------------------------------------------------------
// Closed dates and slot blocks (owner and staff)
// -----------------------------------------------------------------------------
export async function addClosedDate(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = z.object({ date: dateField, reason: optionalText(120) }).safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa la fecha.", zodErrors(parsed.error));
  const supabase = await adminClient();
  const { error } = await supabase.from("closed_dates").insert(parsed.data);
  if (error) return dbFail(error);
  return done("Día marcado como cerrado. Las reservas ya existentes de ese día no se cancelan automáticamente.");
}

export async function deleteClosedDate(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = idSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("closed_dates").delete().eq("id", parsed.data.id);
  if (error) return dbFail(error);
  return done("Día reabierto.");
}

const blockSchema = z
  .object({ date: dateField, starts_at: timeField, ends_at: timeField, reason: optionalText(120) })
  .refine((v) => v.ends_at > v.starts_at, { path: ["ends_at"], message: "Debe ser posterior al inicio." });

export async function addSlotBlock(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = blockSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const supabase = await adminClient();
  const { error } = await supabase.from("slot_blocks").insert(parsed.data);
  if (error) return dbFail(error);
  return done("Franja bloqueada.");
}

export async function deleteSlotBlock(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = idSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("slot_blocks").delete().eq("id", parsed.data.id);
  if (error) return dbFail(error);
  return done("Bloqueo eliminado.");
}
