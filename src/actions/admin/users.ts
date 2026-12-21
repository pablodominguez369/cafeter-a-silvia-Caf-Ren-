"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminForAction } from "@/lib/admin/auth";
import { DENIED, fail, formObject, ok, zodErrors, type FormState } from "@/lib/admin/form";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getServiceSupabase } from "@/lib/supabase/service";

const password = z
  .string()
  .min(10, "Mínimo 10 caracteres.")
  .max(72, "Máximo 72 caracteres.")
  .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "Combina letras y números.");

const createSchema = z.object({
  email: z.email("Correo no válido.").max(254),
  display_name: z.string().trim().max(60).optional().transform((v) => v || null),
  role: z.enum(["owner", "staff"]),
  password,
});

/** Owner only: creates a panel account (no public sign-up exists). */
export async function createAdminUser(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction(true))) return DENIED;
  const parsed = createSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const { email, password: pw, role, display_name } = parsed.data;

  const service = getServiceSupabase();
  const { data, error } = await service.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error || !data.user) {
    console.error("[admin] create user", error?.message);
    return fail(error?.message?.includes("already") ? "Ya existe una cuenta con ese correo." : "No se ha podido crear la cuenta.");
  }
  const { error: insError } = await service.from("admin_users").insert({ user_id: data.user.id, role, display_name });
  if (insError) {
    await service.auth.admin.deleteUser(data.user.id);
    console.error("[admin] admin_users insert", insError.message);
    return fail("No se ha podido dar acceso al panel.");
  }
  revalidatePath("/admin/usuarios");
  return ok(`Cuenta creada. Comunica la contraseña a ${email} por un canal seguro y pídele que la cambie en «Mi cuenta».`);
}

/** Owner only: removes panel access and deletes the login. Never the last owner or yourself. */
export async function removeAdminUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await adminForAction(true);
  if (!me) return DENIED;
  const id = z.uuid().safeParse(formData.get("user_id"));
  if (!id.success) return fail("Datos no válidos.");
  if (id.data === me.userId) return fail("No puedes eliminar tu propia cuenta.");

  const service = getServiceSupabase();
  const { data: target } = await service.from("admin_users").select("role").eq("user_id", id.data).maybeSingle();
  if (!target) return fail("Usuario no encontrado.");
  if (target.role === "owner") {
    const { count } = await service.from("admin_users").select("user_id", { count: "exact", head: true }).eq("role", "owner");
    if ((count ?? 0) <= 1) return fail("Debe quedar al menos un propietario.");
  }
  const { error } = await service.auth.admin.deleteUser(id.data); // admin_users row is removed by ON DELETE CASCADE
  if (error) {
    console.error("[admin] delete user", error.message);
    return fail("No se ha podido eliminar la cuenta.");
  }
  revalidatePath("/admin/usuarios");
  return ok("Acceso eliminado.");
}

const changeSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden." });

/** Any admin: changes their own password. */
export async function changeOwnPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await adminForAction())) return DENIED;
  const parsed = changeSchema.safeParse(formObject(formData));
  if (!parsed.success) return fail("Revisa los campos marcados.", zodErrors(parsed.error));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[admin] password", error.message);
    return fail("No se ha podido cambiar la contraseña.");
  }
  return ok("Contraseña actualizada.");
}
