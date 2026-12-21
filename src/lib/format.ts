const intlLocale: Record<string, string> = { es: "es-ES", en: "en-GB", de: "de-DE", fr: "fr-FR" };

export function toIntlLocale(locale: string) {
  return intlLocale[locale] ?? "es-ES";
}

export function formatPrice(cents: number | null, locale: string): string | null {
  if (cents === null || cents === undefined) return null;
  return new Intl.NumberFormat(toIntlLocale(locale), { style: "currency", currency: "EUR" }).format(cents / 100);
}

/** "09:30:00" -> "09:30" */
export function formatTime(value: string): string {
  return value.slice(0, 5);
}

/** Formats a YYYY-MM-DD date (no timezone shift) for display. */
export function formatDate(isoDate: string, locale: string, opts: Intl.DateTimeFormatOptions = { dateStyle: "full" }) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat(toIntlLocale(locale), { ...opts, timeZone: "UTC" }).format(date);
}

/** Today's date in Burgos as YYYY-MM-DD. */
export function todayInMadrid(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days, 12));
  return date.toISOString().slice(0, 10);
}
