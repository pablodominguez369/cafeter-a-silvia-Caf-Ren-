import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import type { BusinessInfo, OpeningHour } from "@/lib/types";
// Data confirmed by the owner (same values as supabase/seed.sql). Used when the
// site runs without a database (design preview) and as defaults for empty fields.
import content from "@/content/business.json";

const FALLBACK = content.business as BusinessInfo;

export const getBusinessInfo = cache(async (): Promise<BusinessInfo> => {
  const supabase = getPublicSupabase();
  if (!supabase) return FALLBACK;
  const { data, error } = await supabase.from("business_settings").select("*").eq("id", 1).maybeSingle();
  if (error || !data) {
    if (error) console.error("[business]", error.message);
    return FALLBACK;
  }
  return {
    ...FALLBACK,
    ...data,
    latitude: data.latitude === null ? null : Number(data.latitude),
    longitude: data.longitude === null ? null : Number(data.longitude),
  };
});

export const getOpeningHours = cache(async (): Promise<OpeningHour[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return content.opening_hours as OpeningHour[];
  const { data, error } = await supabase
    .from("opening_hours")
    .select("id, weekday, opens_at, closes_at")
    .order("weekday")
    .order("opens_at");
  if (error) {
    console.error("[opening_hours]", error.message);
    return [];
  }
  return data ?? [];
});
