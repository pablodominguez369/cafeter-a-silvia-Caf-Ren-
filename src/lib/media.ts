import { publicEnv } from "@/lib/env";

export const MEDIA_BUCKET = "media";

/**
 * Resolves an image path stored in the database:
 *  - "/images/..." -> static file shipped with the site (public/)
 *  - "products/abc.jpg" -> object in the Supabase Storage "media" bucket
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path;
  if (/^https:\/\//.test(path)) return path;
  if (!publicEnv.supabaseUrl) return null;
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
