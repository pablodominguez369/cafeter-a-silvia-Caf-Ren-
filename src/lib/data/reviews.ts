import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import type { Review } from "@/lib/types";

/** Only published reviews that were copied from a verifiable public source. */
export const getPublishedReviews = cache(async (): Promise<Review[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select("id, author_name, rating, body, source, source_url, review_date")
    .eq("is_published", true)
    .order("review_date", { ascending: false, nullsFirst: false })
    .limit(12);
  if (error) {
    console.error("[reviews]", error.message);
    return [];
  }
  return data ?? [];
});
