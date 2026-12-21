import "server-only";
import { serverEnv } from "@/lib/env.server";

export type SendResult = { status: "sent" | "failed" | "skipped"; id?: string; error?: string };

export function isEmailConfigured() {
  return Boolean(serverEnv.resendApiKey && serverEnv.emailFrom);
}

/**
 * Sends a transactional email through Resend's REST API.
 * https://resend.com/docs/api-reference/emails/send-email
 * Returns "skipped" (never pretends success) when the provider is not configured.
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string | null;
  idempotencyKey?: string;
}): Promise<SendResult> {
  if (!isEmailConfigured()) return { status: "skipped", error: "email_not_configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serverEnv.resendApiKey}`,
        "Content-Type": "application/json",
        ...(params.idempotencyKey ? { "Idempotency-Key": params.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: serverEnv.emailFrom,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok) return { status: "failed", error: `${res.status} ${body.name ?? ""} ${body.message ?? ""}`.trim() };
    return { status: "sent", id: body.id };
  } catch (e) {
    return { status: "failed", error: e instanceof Error ? e.message : String(e) };
  }
}
