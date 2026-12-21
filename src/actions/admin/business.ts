"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminForAction } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { revalidatePublicSite } from "@/lib/admin/revalidate";
import { DENIED, fail, formObject, ok, optionalText, zodErrors, type FormState } from "@/lib/admin/form";

const optionalMatch = (re: RegExp, message: string, max = 300) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => v === "" || re.test(v), message)
    .transform((v) => (v === "" ? null : v));

const optionalNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(",", "."))
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max), "Coordenada no válida.")
    .transform((v) => (v === "" ? null : Number(v)));

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  legal_name: optionalText(200),
  tax_id: optionalMatch(/^[A-Za-z0-9-]{8,15}$/, "NIF/CIF no válido."),
  address_line: optionalText(200),
  postal_code: optionalMatch(/^[0-9]{5}$/, "Código postal de 5 cifras."),
  city: z.string().trim().min(2).max(80),
  region: optionalText(80),
  latitude: optionalNumber(-90, 90),
  longitude: optionalNumber(-180, 180),
  phone: optionalMatch(/^\+?[0-9 ]{6,20}$/, "Teléfono no válido (solo números, espacios y +)."),
  whatsapp: optionalMatch(/^\+?[0-9 ]{6,20}$/, "Número no válido (solo números, espacios y +)."),
  email: optionalMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Correo no válido."),
  instagram_url: optionalMatch(/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]+\/?$/, "Debe ser https://www.instagram.com/usuario"),
  google_maps_url: optionalMatch(/^https:\/\/\S+$/, "Debe empezar por https://", 500),
  google_review_url: optionalMatch(/^https:\/\/\S+$/, "Debe empezar por https://", 500),
  price_range: z.enum(["", "€", "€€", "€€€"]).transform((v) => v || null),
});

export async function saveBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const supabase = await adminClient();
  const { error } = await supabase.from("business_settings").update(parsed.data).eq("id", 1);
  if (error) {
    console.error("[admin] business", error.message);
    return error.code === "42501" ? DENIED : fail("No se ha podido guardar.");
  }
  revalidatePublicSite();
  revalidatePath("/admin", "layout");
  return ok("Datos guardados. La web se actualiza en unos segundos.");
}
