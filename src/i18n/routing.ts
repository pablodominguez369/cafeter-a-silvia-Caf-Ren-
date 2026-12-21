import { defineRouting } from "next-intl/routing";

export const locales = ["es", "en", "de", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export const localeNames: Record<Locale, string> = {
  es: "Español",
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/**
 * Localized, SEO-friendly URLs for every page.
 * Keys are the internal routes (folders under src/app/[locale]).
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
  // Locale cookie is a preference cookie; we don't need it (the URL carries the locale).
  localeCookie: false,
  pathnames: {
    "/": "/",
    "/carta": { es: "/carta", en: "/menu", de: "/speisekarte", fr: "/carte" },
    "/desayunos-y-brunch": {
      es: "/desayunos-y-brunch",
      en: "/breakfast-and-brunch",
      de: "/fruehstueck-und-brunch",
      fr: "/petit-dejeuner-et-brunch",
    },
    "/reservas": { es: "/reservas", en: "/reservations", de: "/reservierung", fr: "/reservation" },
    "/reservas/gestionar": {
      es: "/reservas/gestionar",
      en: "/reservations/manage",
      de: "/reservierung/verwalten",
      fr: "/reservation/gerer",
    },
    "/galeria": { es: "/galeria", en: "/gallery", de: "/galerie", fr: "/galerie" },
    "/contacto": { es: "/contacto", en: "/contact", de: "/kontakt", fr: "/contact" },
    "/preguntas-frecuentes": {
      es: "/preguntas-frecuentes",
      en: "/faq",
      de: "/haeufige-fragen",
      fr: "/questions-frequentes",
    },
    "/privacidad": { es: "/privacidad", en: "/privacy", de: "/datenschutz", fr: "/confidentialite" },
    "/cookies": { es: "/cookies", en: "/cookies", de: "/cookies", fr: "/cookies" },
    "/aviso-legal": { es: "/aviso-legal", en: "/legal-notice", de: "/impressum", fr: "/mentions-legales" },
  },
});

export type AppPathname = keyof typeof routing.pathnames;

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}
