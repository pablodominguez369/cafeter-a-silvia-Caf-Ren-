import "server-only";
import { serverEnv } from "@/lib/env.server";
import type { SendResult } from "./email";

export function isWhatsAppConfigured() {
  return Boolean(serverEnv.whatsappToken && serverEnv.whatsappPhoneNumberId && serverEnv.whatsappApiVersion);
}

/** "+34 600 000 000" -> "34600000000" (Spanish numbers without prefix get +34). */
export function toWhatsAppNumber(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (!phone.trim().startsWith("+") && digits.length === 9) digits = `34${digits}`;
  return digits;
}

/**
 * Sends an APPROVED message template through the WhatsApp Business Platform
 * (Meta Cloud API). Business-initiated messages require pre-approved templates
 * and are billed by Meta per delivered template message.
 * Returns "skipped" when credentials or the template name are missing.
 */
export async function sendWhatsAppTemplate(params: {
  to: string;
  template: string;
  language: string;
  bodyParams: string[];
}): Promise<SendResult> {
  if (!isWhatsAppConfigured()) return { status: "skipped", error: "whatsapp_not_configured" };
  if (!params.template) return { status: "skipped", error: "whatsapp_template_not_configured" };
  try {
    const url = `https://graph.facebook.com/${serverEnv.whatsappApiVersion}/${serverEnv.whatsappPhoneNumberId}/messages`;
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${serverEnv.whatsappToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: toWhatsAppNumber(params.to),
        type: "template",
        template: {
          name: params.template,
          language: { code: params.language },
          components: [{ type: "body", parameters: params.bodyParams.map((text) => ({ type: "text", text })) }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number };
    };
    if (!res.ok) return { status: "failed", error: `${res.status} ${body.error?.code ?? ""} ${body.error?.message ?? ""}`.trim() };
    return { status: "sent", id: body.messages?.[0]?.id };
  } catch (e) {
    return { status: "failed", error: e instanceof Error ? e.message : String(e) };
  }
}
