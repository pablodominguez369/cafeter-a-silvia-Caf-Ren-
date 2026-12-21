"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getServiceSupabase } from "@/lib/supabase/service";
import { getClientIpHash } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rate-limit";
import type { FormState } from "@/lib/admin/form";

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, message: "Introduce un correo y una contraseña válidos." };

  // Brute-force protection on top of Supabase Auth's own rate limits.
  const ip = await getClientIpHash();
  const [ipOk, emailOk] = await Promise.all([
    rateLimit(`login:ip:${ip}`, 900, 10),
    rateLimit(`login:email:${parsed.data.email.toLowerCase()}`, 900, 5),
  ]);
  if (!ipOk || !emailOk) return { ok: false, message: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  // Same message for unknown email and wrong password (no account enumeration).
  if (error || !data.user) return { ok: false, message: "Correo o contraseña incorrectos." };

  const { data: admin } = await getServiceSupabase()
    .from("admin_users")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { ok: false, message: "Esta cuenta no tiene acceso al panel." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
