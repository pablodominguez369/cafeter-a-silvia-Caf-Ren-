import "server-only";
import { locales, type Locale } from "@/i18n/routing";

type Client = Awaited<ReturnType<typeof import("@/lib/admin/data").adminClient>>;

/**
 * Saves per-locale rows: upserts locales with content and deletes empty ones
 * (Spanish is always required, so it is never deleted).
 */
export async function saveTranslations(
  supabase: Client,
  table: string,
  fk: string,
  id: string,
  rows: Record<Locale, Record<string, string | null> | null>,
): Promise<{ message: string } | null> {
  const upserts = locales
    .filter((l) => rows[l])
    .map((l) => ({ [fk]: id, locale: l, ...rows[l] }));
  const empty = locales.filter((l) => !rows[l] && l !== "es");
  if (upserts.length) {
    const { error } = await supabase.from(table).upsert(upserts, { onConflict: `${fk},locale` });
    if (error) return error;
  }
  if (empty.length) {
    const { error } = await supabase.from(table).delete().eq(fk, id).in("locale", empty);
    if (error) return error;
  }
  return null;
}
