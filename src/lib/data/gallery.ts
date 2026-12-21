import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import { mediaUrl } from "@/lib/media";
import { pickTranslation } from "./translate";
import type { GalleryImage } from "@/lib/types";
// Same rows as supabase/seed.sql: used when the site runs without a database (design preview).
import fallbackRows from "@/content/gallery-fallback.json";

type Row = {
  id: string;
  image_path: string;
  category: GalleryImage["category"];
  width: number | null;
  height: number | null;
  gallery_image_translations: { locale: string; alt: string }[];
};

export const getGalleryImages = cache(async (locale: string): Promise<GalleryImage[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return toImages(fallbackRows as Row[], locale);
  const { data, error } = await supabase
    .from("gallery_images")
    .select("id, image_path, category, width, height, gallery_image_translations(locale, alt)")
    .eq("is_active", true)
    .order("sort_order");
  if (error) {
    console.error("[gallery]", error.message);
    return [];
  }
  return toImages((data ?? []) as Row[], locale);
});

function toImages(rows: Row[], locale: string): GalleryImage[] {
  return rows
    .map((g) => {
      const url = mediaUrl(g.image_path);
      if (!url) return null;
      return {
        id: g.id,
        url,
        category: g.category,
        width: g.width,
        height: g.height,
        alt: pickTranslation(g.gallery_image_translations, locale)?.alt ?? "Café René",
      };
    })
    .filter((g): g is GalleryImage => g !== null);
}
