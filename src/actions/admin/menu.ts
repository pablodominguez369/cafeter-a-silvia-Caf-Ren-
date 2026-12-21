"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/routing";
import { adminForAction } from "@/lib/admin/auth";
import { ALLERGENS } from "@/lib/allergens";
import { adminClient } from "@/lib/admin/data";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { saveTranslations } from "@/lib/admin/translations";
import { DENIED, checkbox, fail, formObject, imagePathField, intField, localized, ok, priceField, zodErrors, type FormState } from "@/lib/admin/form";


function refresh() {
  revalidatePublicSite();
  revalidatePath("/admin/carta", "layout");
}

function logError(scope: string, error: { message: string }) {
  console.error(`[admin] ${scope}`, error.message);
  return fail("No se ha podido guardar. Inténtalo de nuevo.");
}

// -----------------------------------------------------------------------------
// Products
// -----------------------------------------------------------------------------
const productSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  category_id: z.uuid("Elige una categoría."),
  price: priceField,
  image_path: imagePathField,
  sort_order: intField(0, 9999),
  is_available: checkbox,
  is_featured: checkbox,
  is_published: checkbox,
});

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = productSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const names = localized(formData, "name");
  const descriptions = localized(formData, "description");
  if (names.es.length < 2) return fail("El nombre en español es obligatorio.", { name_es: "Obligatorio." });
  for (const l of locales) {
    if (names[l].length > 120) return fail("Nombre demasiado largo.", { [`name_${l}`]: "Máximo 120 caracteres." });
    if (descriptions[l].length > 500) return fail("Descripción demasiado larga.", { [`description_${l}`]: "Máximo 500 caracteres." });
  }
  const allergens = formData.getAll("allergens").map(String).filter((a) => (ALLERGENS as readonly string[]).includes(a));

  const { id, price, ...rest } = parsed.data;
  // Editing a demo product turns it into a real one only when the owner says so.
  const isDemo = formData.get("is_demo") === "on";
  const row = { ...rest, price_cents: price, allergens, is_demo: isDemo };

  const supabase = await adminClient();
  let productId = id;
  if (productId) {
    const { error } = await supabase.from("products").update(row).eq("id", productId);
    if (error) return logError("product update", error);
  } else {
    const { data, error } = await supabase.from("products").insert(row).select("id").single();
    if (error || !data) return logError("product insert", error ?? { message: "no row" });
    productId = data.id;
  }

  const rows = Object.fromEntries(
    locales.map((l) => [l, names[l] ? { name: names[l], description: descriptions[l] || null } : null]),
  ) as Record<Locale, Record<string, string | null> | null>;
  const tError = await saveTranslations(supabase, "product_translations", "product_id", productId, rows);
  if (tError) return logError("product translations", tError);

  refresh();
  if (!id) redirect(`/admin/carta/${productId}?created=1`);
  return ok("Producto guardado.");
}

export async function deleteProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("products").delete().eq("id", id.data);
  if (error) return logError("product delete", error);
  refresh();
  redirect("/admin/carta?deleted=1");
}

const quickSchema = z.object({
  id: z.uuid(),
  field: z.enum(["is_available", "is_featured", "is_published"]),
  value: checkbox,
});

/** One-click toggles from the product list (available / featured / published). */
export async function toggleProductFlag(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = quickSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase
    .from("products")
    .update({ [parsed.data.field]: parsed.data.value })
    .eq("id", parsed.data.id);
  if (error) return logError("product toggle", error);
  refresh();
  return ok("Actualizado.");
}

// -----------------------------------------------------------------------------
// Categories
// -----------------------------------------------------------------------------
const categorySchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones (p. ej. tartas-caseras)."),
  sort_order: intField(0, 9999),
  is_active: checkbox,
});

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = categorySchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const names = localized(formData, "name");
  if (names.es.length < 2) return fail("El nombre en español es obligatorio.", { name_es: "Obligatorio." });

  const { id, ...row } = parsed.data;
  const supabase = await adminClient();
  let categoryId = id;
  if (categoryId) {
    const { error } = await supabase.from("categories").update(row).eq("id", categoryId);
    if (error) return error.code === "23505" ? fail("Ya existe una categoría con ese identificador.") : logError("category update", error);
  } else {
    const { data, error } = await supabase.from("categories").insert(row).select("id").single();
    if (error || !data) return error?.code === "23505" ? fail("Ya existe una categoría con ese identificador.") : logError("category insert", error ?? { message: "no row" });
    categoryId = data.id;
  }
  const rows = Object.fromEntries(
    locales.map((l) => [l, names[l] ? { name: names[l].slice(0, 80) } : null]),
  ) as Record<Locale, Record<string, string | null> | null>;
  const tError = await saveTranslations(supabase, "category_translations", "category_id", categoryId, rows);
  if (tError) return logError("category translations", tError);
  refresh();
  return ok(id ? "Categoría guardada." : "Categoría creada.");
}

export async function deleteCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from("categories").delete().eq("id", id.data);
  if (error) {
    if (error.code === "23503") return fail("La categoría tiene productos. Muévelos o elimínalos antes.");
    return logError("category delete", error);
  }
  refresh();
  return ok("Categoría eliminada.");
}
