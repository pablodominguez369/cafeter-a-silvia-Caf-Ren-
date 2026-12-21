import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminRole = "owner" | "staff";
export type AdminSession = { userId: string; email: string | null; role: AdminRole; displayName: string | null };

/**
 * Verifies the session against Supabase Auth (signed JWT via getClaims) and
 * checks that the user is listed in admin_users. Cached per request.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role, display_name")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (!admin) return null;

  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: admin.role as AdminRole,
    displayName: admin.display_name,
  };
});

/** For admin pages: redirects to the login page when there is no valid admin session. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** For owner-only pages. */
export async function requireOwner(): Promise<AdminSession> {
  const session = await requireAdmin();
  if (session.role !== "owner") redirect("/admin?denied=1");
  return session;
}

/** For server actions: never redirects, returns null when not allowed. */
export async function adminForAction(ownerOnly = false): Promise<AdminSession | null> {
  const session = await getAdminSession();
  if (!session) return null;
  if (ownerOnly && session.role !== "owner") return null;
  return session;
}
