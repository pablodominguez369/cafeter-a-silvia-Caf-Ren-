"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales } from "@/i18n/routing";
import { adminForAction } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { defaultEntries, EDITABLE_NAMESPACES } from "@/lib/admin/messages";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { DENIED, fail, ok, type FormState } from "@/lib/admin/form";
import { validateOverride } from "@/lib/i18n/icu";
import { SITE_IMAGE_SLOTS } from "@/lib/data/content";

const target = z.object({
  namespace: z.string().refine((v) => v in EDITABLE_NAMESPACES),
  locale: z.enum(locales),
});

/**
 * Saves the texts of one section/language. Fields are named `t:<key>`.
 * Empty or unchanged values remove the override (the default text is used).
 */
export async function saveTexts(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = target.safeParse({ namespace: formData.get("namespace"), locale: formData.get("locale") });
  if (!parsed.success) return fail("Sección no válida.");
  const { namespace, locale } = parsed.data;

  const upserts: { key: string; locale: string; value: string; updated_by: string }[] = [];
  const removals: string[] = [];
  const errors: Record<string, string> = {};

  for (const entry of defaultEntries(namespace, locale)) {
    if (entry.complex) continue;
    const raw = formData.get(`t:${entry.key}`);
    if (typeof raw !== "string") continue;
    const value = raw.replace(/\r\n/g, "\n").trim();
    if (value === "" || value === entry.defaultText) {
      removals.push(entry.key);
      continue;
    }
    if (value.length > 2000) {
      errors[`t:${entry.key}`] = "Máximo 2000 caracteres.";
      continue;
    }
    const problem = validateOverride(entry.defaultText, value);
    if (problem) {
      errors[`t:${entry.key}`] = problem;
      continue;
    }
    upserts.push({ key: entry.key, locale, value, updated_by: admin.userId });
  }
  if (Object.keys(errors).length) return fail("Hay textos con formato no válido. No se ha guardado nada.", errors);

  const supabase = await adminClient();
  if (upserts.length) {
    const { error } = await supabase.from("content_blocks").upsert(upserts, { onConflict: "key,locale" });
    if (error) return (console.error("[admin] texts", error.message), fail("No se ha podido guardar."));
  }
  if (removals.length) {
    const { error } = await supabase.from("content_blocks").delete().eq("locale", locale).in("key", removals);
    if (error) return (console.error("[admin] texts", error.message), fail("No se ha podido guardar."));
  }
  revalidatePublicSite();
  revalidatePath("/admin/contenidos");
  return ok(`Textos guardados (${upserts.length} personalizados).`);
}

/** Replaces (or restores) the image of a fixed slot of the website. */
export async function saveSiteImage(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const slot = String(formData.get("slot") ?? "");
  if (!(slot in SITE_IMAGE_SLOTS)) return fail("Hueco de imagen no válido.");
  const path = String(formData.get("image_path") ?? "").trim();
  const supabase = await adminClient();
  const isDefault = path === "" || path === SITE_IMAGE_SLOTS[slot as keyof typeof SITE_IMAGE_SLOTS];
  if (!isDefault && !/^site\/[A-Za-z0-9_.-]+$/.test(path)) return fail("Imagen no válida.");
  const { error } = isDefault
    ? await supabase.from("site_images").delete().eq("slot", slot)
    : await supabase.from("site_images").upsert({ slot, image_path: path }, { onConflict: "slot" });
  if (error) return (console.error("[admin] site image", error.message), fail("No se ha podido guardar."));
  revalidatePublicSite();
  revalidatePath("/admin/contenidos");
  return ok(isDefault ? "Imagen original restaurada." : "Imagen actualizada.");
}
