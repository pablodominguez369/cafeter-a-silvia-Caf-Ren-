"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/routing";
import { adminForAction } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { saveTranslations } from "@/lib/admin/translations";
import { DENIED, checkbox, fail, formObject, imagePathField, intField, localized, ok, optionalDate, zodErrors, type FormState } from "@/lib/admin/form";

const schema = z
  .object({
    id: z.union([z.literal(""), z.uuid()]),
    image_path: imagePathField,
    starts_on: optionalDate,
    ends_on: optionalDate,
    is_active: checkbox,
    is_featured: checkbox,
    sort_order: intField(0, 9999),
  })
  .refine((v) => !v.starts_on || !v.ends_on || v.ends_on >= v.starts_on, { path: ["ends_on"], message: "Debe ser posterior al inicio." });

function refresh() {
  revalidatePublicSite();
  revalidatePath("/admin/promociones");
}

export async function savePromotion(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const titles = localized(formData, "title");
  const descriptions = localized(formData, "description");
  if (titles.es.length < 2) return fail("El título en español es obligatorio.", { title_es: "Obligatorio." });
  for (const l of locales) {
    if (titles[l].length > 120) return fail("Título demasiado largo.", { [`title_${l}`]: "Máximo 120 caracteres." });
    if (descriptions[l].length > 600) return fail("Descripción demasiado larga.", { [`description_${l}`]: "Máximo 600 caracteres." });
  }
  const { id, ...row } = parsed.data;
  const supabase = await adminClient();
  let promoId = id;
  if (promoId) {
    const { error } = await supabase.from("promotions").update(row).eq("id", promoId);
    if (error) return (console.error("[admin] promo", error.message), fail("No se ha podido guardar."));
  } else {
    const { data, error } = await supabase.from("promotions").insert(row).select("id").single();
    if (error || !data) return (console.error("[admin] promo", error?.message), fail("No se ha podido crear."));
    promoId = data.id;
  }
  const rows = Object.fromEntries(
    locales.map((l) => [l, titles[l] ? { title: titles[l], description: descriptions[l] || null } : null]),
  ) as Record<Locale, Record<string, string | null> | null>;
  const tError = await saveTranslations(supabase, "promotion_translations", "promotion_id", promoId, rows);
  if (tError) return (console.error("[admin] promo t", tError.message), fail("No se han podido guardar los textos."));
  refresh();
  return ok(id ? "Promoción guardada." : "Promoción creada.");
}

export async function deletePromotion(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("promotions").delete().eq("id", id.data);
  if (error) return fail("No se ha podido eliminar.");
  refresh();
  return ok("Promoción eliminada.");
}
