import { z } from "zod";
import { locales, type Locale } from "@/i18n/routing";

/** State returned by every admin form action (used with useActionState). */
export type FormState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

export const ok = (message = "Cambios guardados."): FormState => ({ ok: true, message });
export const fail = (message: string, errors?: Record<string, string>): FormState => ({ ok: false, message, errors });
export const DENIED: FormState = { ok: false, message: "No tienes permiso para realizar esta acción." };

/** Text field: trims; empty string becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const requiredText = (max: number, min = 1) =>
  z.string().trim().min(min, "Campo obligatorio.").max(max, `Máximo ${max} caracteres.`);

// Unchecked checkboxes are absent from FormData: the key must be optional.
export const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("1"), z.literal(""), z.null()])
  .optional()
  .transform((v) => v === "on" || v === "true" || v === "1");

export const intField = (min: number, max: number) =>
  z.coerce.number({ error: "Número no válido." }).int("Debe ser un número entero.").min(min, `Mínimo ${min}.`).max(max, `Máximo ${max}.`);

export const optionalInt = (min: number, max: number) =>
  z
    .union([z.literal(""), z.null(), z.coerce.number().int().min(min).max(max)])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v)));

export const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.");
export const optionalDate = z
  .union([z.literal(""), z.null(), dateField])
  .optional()
  .transform((v) => (v ? v : null));
export const timeField = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:00)?$/, "Hora no válida.").transform((v) => v.slice(0, 5));

/** Price typed as "3,50" or "3.50" -> 350 cents. Empty -> null ("price pending"). */
export const priceField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n) || n < 0 || n > 10000) {
      ctx.addIssue({ code: "custom", message: "Precio no válido." });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

/** Turns a FormData into a plain object (last value wins; arrays via getAll elsewhere). */
export function formObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") out[k] = v;
  return out;
}

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

/** Reads per-locale fields named `${field}_${locale}`. */
export function localized(formData: FormData, field: string): Record<Locale, string> {
  return Object.fromEntries(
    locales.map((l) => [l, String(formData.get(`${field}_${l}`) ?? "").trim()]),
  ) as Record<Locale, string>;
}

/** Storage path typed/uploaded in a hidden input: only our bucket paths or site images. */
export const imagePathField = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^\/images\/[A-Za-z0-9/_.-]+$/.test(v) || /^[a-z]+\/[A-Za-z0-9_.-]+$/.test(v), "Imagen no válida.")
  .transform((v) => (v === "" ? null : v));
