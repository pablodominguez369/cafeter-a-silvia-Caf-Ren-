import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";
import { absoluteUrl } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  // Preview deployments (SITE_NOINDEX=1) must not be indexed.
  if (process.env.SITE_NOINDEX === "1") return { rules: [{ userAgent: "*", disallow: "/" }] };
  const managePaths = locales.map((locale) => getPathname({ href: "/reservas/gestionar", locale }));
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", ...managePaths] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
