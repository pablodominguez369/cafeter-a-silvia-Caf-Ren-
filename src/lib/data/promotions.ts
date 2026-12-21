import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import { mediaUrl } from "@/lib/media";
import { pickTranslation } from "./translate";
import type { Promotion } from "@/lib/types";
// Same rows as supabase/seed.sql: used when the site runs without a database (design preview).
import fallbackRows from "@/content/promotions-fallback.json";

type Row = {
  id: string;
  image_path: string | null;
  starts_on: string | null;
  ends_on: string | null;
  is_featured: boolean;
  promotion_translations: { locale: string; title: string; description: string | null }[];
};

/** Active promotions within their dates (date filtering is enforced by RLS). */
export const getActivePromotions = cache(async (locale: string): Promise<Promotion[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return toPromotions(fallbackRows as Row[], locale);
  const { data, error } = await supabase
    .from("promotions")
    .select("id, image_path, starts_on, ends_on, is_featured, promotion_translations(locale, title, description)")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("sort_order");
  if (error) {
    console.error("[promotions]", error.message);
    return [];
  }
  return toPromotions((data ?? []) as Row[], locale);
});

function toPromotions(rows: Row[], locale: string): Promotion[] {
  return rows.map((p) => {
    const t = pickTranslation(p.promotion_translations, locale);
    return {
      id: p.id,
      title: t?.title ?? "",
      description: t?.description ?? null,
      image_url: mediaUrl(p.image_path),
      starts_on: p.starts_on,
      ends_on: p.ends_on,
      is_featured: p.is_featured,
    };
  });
}
