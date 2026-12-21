import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, byLocale } from "@/lib/admin/data";
import { PageHeader } from "@/components/admin/ui";
import { GalleryEditor } from "./GalleryEditor";

export default async function GalleryAdminPage() {
  await requireAdmin();
  const supabase = await adminClient();
  const [{ data: images }, { data: t }] = await Promise.all([
    supabase.from("gallery_images").select("id, image_path, category, width, height, sort_order, is_active").order("sort_order"),
    supabase.from("gallery_image_translations").select("image_id, locale, alt"),
  ]);
  const tr = byLocale(t, "image_id");
  return (
    <>
      <PageHeader
        title="Galería"
        description="Usa solo fotografías reales del local o con licencia. No subas imágenes de proveedores o de stock presentadas como propias."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <GalleryEditor image={null} />
        </div>
        {(images ?? []).map((img) => (
          <GalleryEditor
            key={img.id}
            image={{ ...img, alts: Object.fromEntries(Object.entries(tr.get(img.id) ?? {}).map(([l, r]) => [l, r.alt])) }}
          />
        ))}
      </div>
    </>
  );
}
