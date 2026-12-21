import type { MetadataRoute } from "next";
import { locales, defaultLocale, type AppPathname } from "@/i18n/routing";
import { localizedUrl } from "@/lib/seo/metadata";

// Public, indexable pages. The booking management page is private (token links) and excluded.
const pages: { href: AppPathname; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { href: "/", priority: 1, changeFrequency: "weekly" },
  { href: "/carta", priority: 0.9, changeFrequency: "weekly" },
  { href: "/desayunos-y-brunch", priority: 0.9, changeFrequency: "monthly" },
  { href: "/reservas", priority: 0.8, changeFrequency: "monthly" },
  { href: "/galeria", priority: 0.6, changeFrequency: "monthly" },
  { href: "/contacto", priority: 0.8, changeFrequency: "monthly" },
  { href: "/preguntas-frecuentes", priority: 0.5, changeFrequency: "monthly" },
  { href: "/privacidad", priority: 0.1, changeFrequency: "yearly" },
  { href: "/cookies", priority: 0.1, changeFrequency: "yearly" },
  { href: "/aviso-legal", priority: 0.1, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap(({ href, priority, changeFrequency }) =>
    locales.map((locale) => ({
      url: localizedUrl(href, locale),
      changeFrequency,
      priority: locale === defaultLocale ? priority : Math.max(0.1, priority - 0.1),
      alternates: {
        languages: Object.fromEntries([
          ...locales.map((l) => [l, localizedUrl(href, l)]),
          ["x-default", localizedUrl(href, defaultLocale)],
        ]),
      },
    })),
  );
}
