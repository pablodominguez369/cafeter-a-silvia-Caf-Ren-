import "server-only";
import { revalidatePath } from "next/cache";

/** Public pages are ISR (5 min). After an admin change, refresh them right away. */
export function revalidatePublicSite() {
  revalidatePath("/", "layout");
}
