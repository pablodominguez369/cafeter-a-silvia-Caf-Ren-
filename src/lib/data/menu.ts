import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import { mediaUrl } from "@/lib/media";
import { pickTranslation } from "./translate";
import type { Category, Product } from "@/lib/types";
// Same rows as supabase/seed.sql: used when the site runs without a database (design preview).
import fallback from "@/content/menu.json";

type CategoryRow = {
  id: string;
  slug: string;
  sort_order: number;
  category_translations: { locale: string; name: string; description: string | null }[];
};

type ProductRow = {
  id: string;
  category_id: string;
  price_cents: number | null;
  image_path: string | null;
  allergens: string[];
  is_available: boolean;
  is_featured: boolean;
  is_demo: boolean;
  sort_order: number;
  categories: { slug: string } | null;
  product_translations: { locale: string; name: string; description: string | null }[];
};

export const getCategories = cache(async (locale: string): Promise<Category[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return toCategories(fallback.categories as CategoryRow[], locale);
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, sort_order, category_translations(locale, name, description)")
    .eq("is_active", true)
    .order("sort_order");
  if (error) {
    console.error("[menu] categories", error.message);
    return [];
  }
  return toCategories((data ?? []) as CategoryRow[], locale);
});

function toCategories(rows: CategoryRow[], locale: string): Category[] {
  return rows.map((c) => {
    const t = pickTranslation(c.category_translations, locale);
    return { id: c.id, slug: c.slug, sort_order: c.sort_order, name: t?.name ?? c.slug, description: t?.description ?? null };
  });
}

const PRODUCT_SELECT =
  "id, category_id, price_cents, image_path, allergens, is_available, is_featured, is_demo, sort_order, categories(slug), product_translations(locale, name, description)";

function mapProduct(row: ProductRow, locale: string): Product {
  const t = pickTranslation(row.product_translations, locale);
  return {
    id: row.id,
    category_id: row.category_id,
    category_slug: row.categories?.slug ?? "",
    name: t?.name ?? "—",
    description: t?.description ?? null,
    price_cents: row.price_cents,
    image_url: mediaUrl(row.image_path),
    allergens: row.allergens ?? [],
    is_available: row.is_available,
    is_featured: row.is_featured,
    is_demo: row.is_demo,
  };
}

export const getProducts = cache(async (locale: string): Promise<Product[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return (fallback.products as unknown as ProductRow[]).map((p) => mapProduct(p, locale));
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");
  if (error) {
    console.error("[menu] products", error.message);
    return [];
  }
  return ((data ?? []) as unknown as ProductRow[]).map((p) => mapProduct(p, locale));
});

export async function getFeaturedProducts(locale: string, limit = 6): Promise<Product[]> {
  const products = await getProducts(locale);
  return products.filter((p) => p.is_featured).slice(0, limit);
}
