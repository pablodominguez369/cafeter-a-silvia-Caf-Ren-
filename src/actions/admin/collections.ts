"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales, type Locale } from "@/i18n/routing";
import { adminForAction } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { saveTranslations } from "@/lib/admin/translations";
import { DENIED, checkbox, fail, formObject, intField, localized, ok, optionalDate, optionalInt, zodErrors, type FormState } from "@/lib/admin/form";

function refresh(path: string) {
  revalidatePublicSite();
  revalidatePath(path);
}

function dbFail(scope: string, error: { message: string }) {
  console.error(`[admin] ${scope}`, error.message);
  return fail("No se ha podido guardar.");
}

const idOnly = z.object({ id: z.uuid() });

async function deleteFrom(table: "faqs" | "gallery_images" | "reviews", path: string, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = idOnly.safeParse(formObject(formData));
  if (!parsed.success) return fail("Datos no válidos.");
  const supabase = await adminClient();
  const { error } = await supabase.from(table).delete().eq("id", parsed.data.id);
  if (error) return dbFail(`delete ${table}`, error);
  refresh(path);
  return ok("Eliminado.");
}

// -----------------------------------------------------------------------------
// FAQ
// -----------------------------------------------------------------------------
const faqSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  topic: z.enum(["general", "reservations", "menu", "hours", "location"]),
  sort_order: intField(0, 9999),
  is_active: checkbox,
});

export async function saveFaq(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = faqSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const q = localized(formData, "question");
  const a = localized(formData, "answer");
  if (q.es.length < 3 || a.es.length < 3) return fail("Pregunta y respuesta en español son obligatorias.", { question_es: "Obligatorio.", answer_es: "Obligatorio." });
  for (const l of locales) {
    if (q[l].length > 300) return fail("Pregunta demasiado larga.", { [`question_${l}`]: "Máximo 300 caracteres." });
    if (a[l].length > 3000) return fail("Respuesta demasiado larga.", { [`answer_${l}`]: "Máximo 3000 caracteres." });
    if (l !== "es" && Boolean(q[l]) !== Boolean(a[l])) return fail("En cada idioma rellena pregunta y respuesta, o deja ambas vacías.", { [`answer_${l}`]: "Completa ambas." });
  }
  const { id, ...row } = parsed.data;
  const supabase = await adminClient();
  let faqId = id;
  if (faqId) {
    const { error } = await supabase.from("faqs").update(row).eq("id", faqId);
    if (error) return dbFail("faq", error);
  } else {
    const { data, error } = await supabase.from("faqs").insert(row).select("id").single();
    if (error || !data) return dbFail("faq", error ?? { message: "no row" });
    faqId = data.id;
  }
  const rows = Object.fromEntries(locales.map((l) => [l, q[l] && a[l] ? { question: q[l], answer: a[l] } : null])) as Record<
    Locale,
    Record<string, string | null> | null
  >;
  const tError = await saveTranslations(supabase, "faq_translations", "faq_id", faqId, rows);
  if (tError) return dbFail("faq t", tError);
  refresh("/admin/faq");
  return ok(id ? "Pregunta guardada." : "Pregunta creada.");
}

export async function deleteFaq(_prev: FormState, formData: FormData) {
  return deleteFrom("faqs", "/admin/faq", formData);
}

// -----------------------------------------------------------------------------
// Gallery
// -----------------------------------------------------------------------------
const gallerySchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  image_path: z
    .string()
    .trim()
    .min(1, "Sube una imagen.")
    .max(300)
    .refine((v) => /^\/images\/[A-Za-z0-9/_.-]+$/.test(v) || /^gallery\/[A-Za-z0-9_.-]+$/.test(v), "Imagen no válida."),
  category: z.enum(["interior", "terrace", "products", "drinks", "breakfast", "brunch"]),
  width: optionalInt(1, 20000),
  height: optionalInt(1, 20000),
  sort_order: intField(0, 9999),
  is_active: checkbox,
});

export async function saveGalleryImage(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = gallerySchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const alt = localized(formData, "alt");
  if (alt.es.length < 3) return fail("Describe la foto en español (texto alternativo para accesibilidad y SEO).", { alt_es: "Obligatorio." });
  const { id, ...row } = parsed.data;
  const supabase = await adminClient();
  let imageId = id;
  if (imageId) {
    const { error } = await supabase.from("gallery_images").update(row).eq("id", imageId);
    if (error) return dbFail("gallery", error);
  } else {
    const { data, error } = await supabase.from("gallery_images").insert(row).select("id").single();
    if (error || !data) return dbFail("gallery", error ?? { message: "no row" });
    imageId = data.id;
  }
  const rows = Object.fromEntries(locales.map((l) => [l, alt[l] ? { alt: alt[l].slice(0, 300) } : null])) as Record<
    Locale,
    Record<string, string | null> | null
  >;
  const tError = await saveTranslations(supabase, "gallery_image_translations", "image_id", imageId, rows);
  if (tError) return dbFail("gallery t", tError);
  refresh("/admin/galeria");
  return ok(id ? "Foto guardada." : "Foto añadida a la galería.");
}

export async function deleteGalleryImage(_prev: FormState, formData: FormData) {
  return deleteFrom("gallery_images", "/admin/galeria", formData);
}

// -----------------------------------------------------------------------------
// Reviews (only real reviews, copied with a link to their source)
// -----------------------------------------------------------------------------
const reviewSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  author_name: z.string().trim().min(1, "Obligatorio.").max(120),
  rating: intField(1, 5),
  body: z.string().trim().min(1, "Obligatorio.").max(2000),
  locale: z.union([z.literal(""), z.enum(locales)]).transform((v) => v || null),
  source: z.enum(["google", "tripadvisor", "other"]),
  source_url: z.url({ protocol: /^https$/, error: "Enlace https a la reseña original." }).max(500),
  review_date: optionalDate,
  is_published: checkbox,
  confirm_real: checkbox,
});

export async function saveReview(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = reviewSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const { id, confirm_real, ...row } = parsed.data;
  if (row.is_published && !confirm_real) {
    return fail("Confirma que la reseña es real y que el texto coincide con el original.", { confirm_real: "Obligatorio para publicar." });
  }
  const supabase = await adminClient();
  const { error } = id
    ? await supabase.from("reviews").update(row).eq("id", id)
    : await supabase.from("reviews").insert(row);
  if (error) return dbFail("review", error);
  refresh("/admin/resenas");
  return ok(id ? "Reseña guardada." : "Reseña añadida.");
}

export async function deleteReview(_prev: FormState, formData: FormData) {
  return deleteFrom("reviews", "/admin/resenas", formData);
}
