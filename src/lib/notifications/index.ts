import "server-only";
import { getServiceSupabase } from "@/lib/supabase/service";
import { getPathname } from "@/i18n/navigation";
import { isLocale } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import { decryptToken } from "@/lib/booking/token";
import { formatDate } from "@/lib/format";
import type { PublicReservation } from "@/lib/types";
import { sendEmail, type SendResult } from "./email";
import { sendWhatsAppTemplate } from "./whatsapp";
import { customerEmail, ownerEmail } from "./templates";
import type { NotificationKind } from "./i18n";

export type ReservationEvent =
  | "created"
  | "confirmed"
  | "rejected"
  | "cancelled_by_customer"
  | "cancelled_by_admin"
  | "modified_by_customer"
  | "modified_by_admin"
  | "reminder";

type Settings = {
  owner_notification_email: string | null;
  owner_notification_whatsapp: string | null;
  notify_owner_email: boolean;
  notify_owner_whatsapp: boolean;
  notify_customer_email: boolean;
  notify_customer_whatsapp: boolean;
};

export type NotificationSummary = { channel: "email" | "whatsapp"; recipient: "customer" | "owner"; status: SendResult["status"]; error?: string }[];

function baseKind(event: ReservationEvent): NotificationKind {
  if (event.startsWith("cancelled")) return "cancelled";
  if (event.startsWith("modified")) return "modified";
  return event as NotificationKind;
}

export function manageUrlFor(locale: string, token: string) {
  const l = isLocale(locale) ? locale : "es";
  return `${publicEnv.siteUrl}${getPathname({ href: "/reservas/gestionar", locale: l })}?token=${encodeURIComponent(token)}`;
}

async function log(
  reservationId: string,
  channel: "email" | "whatsapp",
  recipient: "customer" | "owner",
  kind: NotificationKind,
  result: SendResult,
) {
  const { error } = await getServiceSupabase().from("notification_log").insert({
    reservation_id: reservationId,
    channel,
    recipient_type: recipient,
    kind,
    status: result.status,
    provider_message_id: result.id ?? null,
    error: result.error?.slice(0, 500) ?? null,
  });
  if (error) console.error("[notifications] log", error.message);
}

/**
 * Sends every notification that applies to a reservation event, according to
 * the owner's settings, and records the REAL outcome of each attempt
 * (sent / failed / skipped) in notification_log. Never throws.
 */
export async function notifyReservation(
  event: ReservationEvent,
  reservation: PublicReservation,
  opts: { token?: string } = {},
): Promise<NotificationSummary> {
  const summary: NotificationSummary = [];
  try {
    const supabase = getServiceSupabase();
    const [{ data: settings }, { data: row }] = await Promise.all([
      supabase
        .from("booking_settings")
        .select("owner_notification_email, owner_notification_whatsapp, notify_owner_email, notify_owner_whatsapp, notify_customer_email, notify_customer_whatsapp")
        .eq("id", 1)
        .single<Settings>(),
      opts.token
        ? Promise.resolve({ data: null })
        : supabase.from("reservations").select("manage_token_ciphertext").eq("id", reservation.id).single(),
    ]);
    if (!settings) return summary;

    const kind = baseKind(event);
    const token = opts.token ?? decryptToken((row as { manage_token_ciphertext: string | null } | null)?.manage_token_ciphertext);
    const manageUrl = token ? manageUrlFor(reservation.locale, token) : null;
    const businessEmail = await supabase.from("business_settings").select("email").eq("id", 1).single();
    const replyTo = serverEnv.emailReplyTo || businessEmail.data?.email || settings.owner_notification_email;

    const customerTemplateKey =
      kind === "created" ? (reservation.status === "confirmed" ? "created_confirmed" : "created_pending") : kind;

    // ---- Customer: email
    if (settings.notify_customer_email) {
      const mail = customerEmail(customerTemplateKey, reservation, manageUrl);
      const result = await sendEmail({
        to: reservation.customer_email,
        ...mail,
        replyTo,
        idempotencyKey: `${reservation.id}:${event}:${reservation.status}:${reservation.date}:${reservation.start_time}`,
      });
      summary.push({ channel: "email", recipient: "customer", status: result.status, error: result.error });
      await log(reservation.id, "email", "customer", kind, result);
    }

    // ---- Customer: WhatsApp (approved templates only)
    if (settings.notify_customer_whatsapp) {
      const t = serverEnv.whatsappTemplates;
      const template =
        kind === "created" && reservation.status === "pending"
          ? t.customerCreated
          : kind === "created" || kind === "confirmed" || kind === "modified"
            ? t.customerConfirmed
            : kind === "cancelled" || kind === "rejected"
              ? t.customerCancelled
              : kind === "reminder"
                ? t.customerReminder
                : "";
      const result = await sendWhatsAppTemplate({
        to: reservation.customer_phone,
        template,
        language: reservation.locale || serverEnv.whatsappTemplateLanguageFallback,
        bodyParams: [
          reservation.customer_name,
          formatDate(reservation.date, reservation.locale, { dateStyle: "long" }),
          reservation.start_time,
          String(reservation.party_size),
          reservation.code,
        ],
      });
      summary.push({ channel: "whatsapp", recipient: "customer", status: result.status, error: result.error });
      await log(reservation.id, "whatsapp", "customer", kind, result);
    }

    // ---- Owner: only for new bookings and changes made by customers
    const ownerEvent =
      event === "created" ? (reservation.status === "confirmed" ? "created_confirmed" : "created_pending")
      : event === "cancelled_by_customer" ? "cancelled"
      : event === "modified_by_customer" ? "modified"
      : null;

    if (ownerEvent) {
      const adminUrl = `${publicEnv.siteUrl}/admin/reservas/${reservation.id}`;
      if (settings.notify_owner_email && settings.owner_notification_email) {
        const mail = ownerEmail(ownerEvent, reservation, adminUrl);
        const result = await sendEmail({ to: settings.owner_notification_email, ...mail, replyTo: reservation.customer_email });
        summary.push({ channel: "email", recipient: "owner", status: result.status, error: result.error });
        await log(reservation.id, "email", "owner", kind, result);
      }
      if (settings.notify_owner_whatsapp && settings.owner_notification_whatsapp) {
        const t = serverEnv.whatsappTemplates;
        const result = await sendWhatsAppTemplate({
          to: settings.owner_notification_whatsapp,
          template: ownerEvent === "cancelled" ? t.ownerCancelled : t.ownerNew,
          language: "es",
          bodyParams: [
            reservation.code,
            reservation.customer_name,
            formatDate(reservation.date, "es", { dateStyle: "long" }),
            reservation.start_time,
            String(reservation.party_size),
            reservation.customer_phone,
          ],
        });
        summary.push({ channel: "whatsapp", recipient: "owner", status: result.status, error: result.error });
        await log(reservation.id, "whatsapp", "owner", kind, result);
      }
    }
  } catch (e) {
    console.error("[notifications]", e);
  }
  return summary;
}
