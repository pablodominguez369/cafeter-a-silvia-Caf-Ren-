import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { getContentOverrides } from "@/lib/data/content";
import { mergeMessages } from "@/lib/i18n/merge-messages";

/**
 * Loads the bundled default texts for the locale and applies the overrides
 * edited by the owner in /admin (table content_blocks).
 */
export default getRequestConfig(async ({ requestLocale, locale: explicitLocale }) => {
  const requested = explicitLocale ?? (await requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  const defaults = (await import(`../messages/${locale}.json`)).default;
  const overrides = await getContentOverrides(locale);

  return {
    locale,
    timeZone: "Europe/Madrid",
    messages: mergeMessages(defaults, overrides),
  };
});
