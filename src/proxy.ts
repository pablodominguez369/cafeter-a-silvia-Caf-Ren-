import { NextResponse, type NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { routing } from "@/i18n/routing";
import { isSupabaseConfigured } from "@/lib/env";

const intl = createIntlMiddleware(routing);

/**
 * 1. /admin: refreshes the Supabase session cookie and redirects anonymous
 *    visitors to the login page (optimistic check; every admin page and
 *    action verifies the session and the admin role again on the server).
 *    Without Supabase (design-only preview) /admin redirects to the static
 *    admin demo in public/admin-demo (sample data, nothing is saved).
 * 2. Everything else: locale detection and localized routing (next-intl).
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isSupabaseConfigured) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin-demo/admin.html";
      url.search = "";
      return NextResponse.redirect(url);
    }
    let response = NextResponse.next({ request });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );
    const { data } = await supabase.auth.getClaims();
    const isLogin = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    if (!data?.claims && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  return intl(request);
}

export const config = {
  // Skip API routes, Next internals, Vercel internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
