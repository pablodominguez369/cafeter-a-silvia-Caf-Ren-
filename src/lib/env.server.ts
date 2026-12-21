import "server-only";

/** Server-only configuration. Never import this file from a Client Component. */
export const serverEnv = {
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? "",
  // Random secret used to hash IPs for rate limiting (no raw IPs are stored).
  ipHashSalt: process.env.IP_HASH_SALT ?? "",
  cronSecret: process.env.CRON_SECRET ?? "",
  // Email (Resend)
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "",
  emailReplyTo: process.env.EMAIL_REPLY_TO ?? "",
  // WhatsApp Business Platform (Meta Cloud API)
  whatsappToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
  whatsappApiVersion: process.env.WHATSAPP_API_VERSION ?? "",
  whatsappTemplateLanguageFallback: process.env.WHATSAPP_TEMPLATE_FALLBACK_LANG ?? "es",
  whatsappTemplates: {
    customerCreated: process.env.WHATSAPP_TEMPLATE_CUSTOMER_CREATED ?? "",
    customerConfirmed: process.env.WHATSAPP_TEMPLATE_CUSTOMER_CONFIRMED ?? "",
    customerCancelled: process.env.WHATSAPP_TEMPLATE_CUSTOMER_CANCELLED ?? "",
    customerReminder: process.env.WHATSAPP_TEMPLATE_CUSTOMER_REMINDER ?? "",
    ownerNew: process.env.WHATSAPP_TEMPLATE_OWNER_NEW ?? "",
    ownerCancelled: process.env.WHATSAPP_TEMPLATE_OWNER_CANCELLED ?? "",
  },
};
