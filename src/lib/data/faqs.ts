import "server-only";
import { cache } from "react";
import { getPublicSupabase } from "@/lib/supabase/public";
import { pickTranslation } from "./translate";
import type { Faq } from "@/lib/types";
// Same rows as supabase/seed.sql: used when the site runs without a database (design preview).
import fallbackRows from "@/content/faqs-fallback.json";

type Row = {
  id: string;
  topic: string;
  faq_translations: { locale: string; question: string; answer: string }[];
};

export const getFaqs = cache(async (locale: string): Promise<Faq[]> => {
  const supabase = getPublicSupabase();
  if (!supabase) return toFaqs(fallbackRows as Row[], locale);
  const { data, error } = await supabase
    .from("faqs")
    .select("id, topic, faq_translations(locale, question, answer)")
    .eq("is_active", true)
    .order("sort_order");
  if (error) {
    console.error("[faqs]", error.message);
    return [];
  }
  return toFaqs((data ?? []) as Row[], locale);
});

function toFaqs(rows: Row[], locale: string): Faq[] {
  return rows
    .map((f) => {
      const t = pickTranslation(f.faq_translations, locale);
      return t ? { id: f.id, topic: f.topic, question: t.question, answer: t.answer } : null;
    })
    .filter((f): f is Faq => f !== null);
}
