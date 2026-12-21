import "server-only";
import { getPublicSupabase } from "@/lib/supabase/public";
import type { Locale } from "@/i18n/routing";

/** Texts edited by the owner for one locale ("Home.hero.title" -> value). */
export async function getContentOverrides(locale: string): Promise<Record<string, string>> {
  const supabase = getPublicSupabase();
  if (!supabase) return {};
  const { data, error } = await supabase.from("content_blocks").select("key, value").eq("locale", locale);
  if (error) {
    console.error("[content] overrides", error.message);
    return {};
  }
  return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
}

export const SITE_IMAGE_SLOTS = {
  "home.hero": "/images/cafe/interior-salon-hero.jpg",
  "home.intro": "/images/cafe/latte-art-corazon.jpg",
  "home.breakfast": "/images/cafe/croissants.jpg",
  "home.savory": "/images/cafe/tostada-tomate.jpg",
  "home.patisserie": "/images/cafe/pastel-mango-eiffel.jpg",
  "home.events": "/images/cafe/local-sofas.jpg",
  "breakfast.hero": "/images/cafe/latte-art-limon.jpg",
  "breakfast.combos": "/images/cafe/croissant-mantequilla.jpg",
  "breakfast.custom": "/images/cafe/latte-art-vitrina.jpg",
  "breakfast.toasts": "/images/cafe/tostada-tomate.jpg",
  "breakfast.savory": "/images/cafe/local-sofas.jpg",
  "breakfast.patisserie": "/images/cafe/eclair.jpg",
  "contact.hero": "/images/cafe/interior-barra.jpg",
  "reservations.aside": "/images/cafe/interior-salon-hero.jpg",
} as const;

export type SiteImageSlot = keyof typeof SITE_IMAGE_SLOTS;

/** Images of fixed site slots, with the owner's replacements applied. */
export async function getSiteImages(): Promise<Record<SiteImageSlot, string>> {
  const result = { ...SITE_IMAGE_SLOTS } as Record<SiteImageSlot, string>;
  const supabase = getPublicSupabase();
  if (!supabase) return result;
  const { data } = await supabase.from("site_images").select("slot, image_path");
  const { mediaUrl } = await import("@/lib/media");
  for (const row of data ?? []) {
    if (row.slot in result) {
      const url = mediaUrl(row.image_path);
      if (url) result[row.slot as SiteImageSlot] = url;
    }
  }
  return result;
}

export type { Locale };
