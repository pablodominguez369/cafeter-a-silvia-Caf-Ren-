import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { locales, defaultLocale, type AppPathname, type Locale } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";

const ogLocale: Record<Locale, string> = { es: "es_ES", en: "en_GB", de: "de_DE", fr: "fr_FR" };

export function absoluteUrl(path: string) {
  return `${publicEnv.siteUrl}${path === "/" ? "" : path}`;
}

export function localizedUrl(href: AppPathname, locale: Locale) {
  return absoluteUrl(getPathname({ href, locale }));
}

/** hreflang alternates for one route. */
export function alternatesFor(href: AppPathname, locale: Locale): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = localizedUrl(href, l);
  languages["x-default"] = localizedUrl(href, defaultLocale);
  return { canonical: localizedUrl(href, locale), languages };
}

type PageMetaInput = {
  locale: Locale;
  href: AppPathname;
  titleKey: string;
  descriptionKey?: string;
  image?: string;
  noIndex?: boolean;
};

export async function buildPageMetadata({ locale, href, titleKey, descriptionKey, image, noIndex }: PageMetaInput): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Meta" });
  const title = t(titleKey);
  const description = t(descriptionKey ?? "defaultDescription");
  const url = localizedUrl(href, locale);
  const ogImage = image ?? "/images/cafe/interior-salon.jpg";
  return {
    title: href === "/" ? { absolute: title } : title,
    description,
    alternates: alternatesFor(href, locale),
    openGraph: {
      type: "website",
      siteName: "Café René",
      title,
      description,
      url,
      locale: ogLocale[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocale[l]),
      images: [{ url: ogImage, width: 1350, height: 1800, alt: "Café René" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
    robots: noIndex ? { index: false, follow: false } : undefined,
  };
}
