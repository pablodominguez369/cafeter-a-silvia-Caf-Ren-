#!/usr/bin/env node
/**
 * Creates the first panel account (owner) or adds another one.
 *
 *   node --env-file=.env.local scripts/create-admin.mjs owner@example.com owner "Nombre"
 *
 * A random password is generated and printed ONCE. Change it in /admin/cuenta.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (never commit them).
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, role = "owner", displayName = null] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !["owner", "staff"].includes(role)) {
  console.error('Uso: node --env-file=.env.local scripts/create-admin.mjs <email> [owner|staff] ["Nombre"]');
  process.exit(1);
}
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en el entorno.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const password = randomBytes(12).toString("base64url") + "7a";

const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
if (error || !data.user) {
  console.error("No se pudo crear el usuario:", error?.message);
  process.exit(1);
}
const { error: insertError } = await supabase.from("admin_users").insert({ user_id: data.user.id, role, display_name: displayName });
if (insertError) {
  await supabase.auth.admin.deleteUser(data.user.id);
  console.error("No se pudo dar acceso al panel:", insertError.message);
  process.exit(1);
}
console.log(`Cuenta creada: ${email} (${role})`);
console.log(`Contraseña temporal (solo se muestra ahora): ${password}`);
console.log("Entra en /admin/login y cámbiala en «Mi cuenta».");
