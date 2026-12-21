import { defaultLocale } from "@/i18n/routing";

/**
 * Picks the translation for the requested locale, falling back to Spanish
 * (the reference language) and finally to any available translation.
 */
export function pickTranslation<T extends { locale: string }>(rows: T[] | null | undefined, locale: string): T | null {
  if (!rows || rows.length === 0) return null;
  return (
    rows.find((r) => r.locale === locale) ??
    rows.find((r) => r.locale === defaultLocale) ??
    rows[0]
  );
}
