"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales } from "@/i18n/routing";
import { adminForAction } from "@/lib/admin/auth";
import { DENIED, checkbox, dateField, fail, formObject, ok, optionalText, timeField, zodErrors, type FormState } from "@/lib/admin/form";
import { adminErrorMessage } from "@/lib/admin/booking-errors";
import { normalizePhone } from "@/lib/booking/schema";
import { encryptToken, generateManageToken } from "@/lib/booking/token";
import { getServiceSupabase } from "@/lib/supabase/service";
import { notifyReservation, type NotificationSummary } from "@/lib/notifications";
import type { PublicReservation, ReservationStatus } from "@/lib/types";

type RpcResult = { ok: boolean; error?: string; unchanged?: boolean; reservation?: PublicReservation };

function notificationNote(summary: NotificationSummary): string {
  const email = summary.find((n) => n.channel === "email" && n.recipient === "customer");
  if (!email) return " No se ha enviado aviso al cliente.";
  if (email.status === "sent") return " Se ha enviado un correo al cliente.";
  if (email.status === "skipped") return " El correo no se ha enviado (email no configurado o desactivado).";
  return " ATENCIÓN: el correo al cliente ha fallado. Avísale por teléfono.";
}

function refresh(id?: string) {
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/reservas/${id}`);
}

// -----------------------------------------------------------------------------
const statusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["pending", "confirmed", "rejected", "cancelled"]),
  notify: checkbox,
});

export async function setReservationStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = statusSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const { id, status, notify } = parsed.data;

  const { data, error } = await getServiceSupabase().rpc("admin_set_reservation_status", {
    p_id: id,
    p_status: status,
    p_actor_user_id: admin.userId,
  });
  if (error) {
    console.error("[admin] status", error.message);
    return fail(adminErrorMessage("generic"));
  }
  const result = data as RpcResult;
  if (!result.ok || !result.reservation) return fail(adminErrorMessage(result.error));
  refresh(id);
  if (result.unchanged) return ok("La reserva ya tenía ese estado.");

  const events: Partial<Record<ReservationStatus, Parameters<typeof notifyReservation>[0]>> = {
    confirmed: "confirmed",
    rejected: "rejected",
    cancelled: "cancelled_by_admin",
  };
  const event = events[status];
  const note = notify && event ? notificationNote(await notifyReservation(event, result.reservation)) : " No se ha avisado al cliente.";
  return ok(`Estado actualizado.${note}`);
}

// -----------------------------------------------------------------------------
const editSchema = z.object({
  id: z.uuid(),
  date: dateField,
  time: timeField,
  party: z.coerce.number().int().min(1).max(200),
  name: z.string().trim().min(2, "Nombre obligatorio.").max(120),
  email: z.email("Correo no válido.").max(254),
  phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^\+?[0-9]{6,15}$/, "Teléfono no válido.")),
  notes: optionalText(500),
  admin_notes: optionalText(1000),
  force: checkbox,
  notify: checkbox,
});

export async function updateReservation(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = editSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const v = parsed.data;

  const { data, error } = await getServiceSupabase().rpc("admin_update_reservation", {
    p_id: v.id,
    p_date: v.date,
    p_time: v.time,
    p_party: v.party,
    p_name: v.name,
    p_email: v.email,
    p_phone: v.phone,
    p_notes: v.notes,
    p_admin_notes: v.admin_notes,
    p_force_capacity: v.force,
    p_actor_user_id: admin.userId,
  });
  if (error) {
    console.error("[admin] update", error.message);
    return fail(adminErrorMessage("generic"));
  }
  const result = data as RpcResult;
  if (!result.ok || !result.reservation) return fail(adminErrorMessage(result.error));
  refresh(v.id);
  const note = v.notify ? notificationNote(await notifyReservation("modified_by_admin", result.reservation)) : "";
  return ok(`Reserva actualizada.${note}`);
}

// -----------------------------------------------------------------------------
const createSchema = editSchema.omit({ id: true, admin_notes: true }).extend({
  locale: z.enum(locales),
  idempotency_key: z.uuid(),
});

export async function createAdminReservation(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = createSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const v = parsed.data;

  const token = generateManageToken();
  const { data, error } = await getServiceSupabase().rpc("create_reservation", {
    p_date: v.date,
    p_time: v.time,
    p_party: v.party,
    p_name: v.name,
    p_email: v.email,
    p_phone: v.phone,
    p_notes: v.notes,
    p_locale: v.locale,
    p_idempotency_key: v.idempotency_key,
    p_token: token,
    p_token_ciphertext: encryptToken(token),
    p_source: "admin",
    p_actor_user_id: admin.userId,
    p_force_capacity: v.force,
  });
  if (error) {
    console.error("[admin] create", error.message);
    return fail(adminErrorMessage("generic"));
  }
  const result = data as RpcResult & { replayed?: boolean };
  if (!result.ok || !result.reservation) return fail(adminErrorMessage(result.error));
  refresh();
  if (result.replayed) return ok(`La reserva ${result.reservation.code} ya estaba creada.`);
  const note = v.notify ? notificationNote(await notifyReservation("created", result.reservation, { token })) : " No se ha avisado al cliente.";
  return ok(`Reserva ${result.reservation.code} creada y confirmada.${note}`);
}
