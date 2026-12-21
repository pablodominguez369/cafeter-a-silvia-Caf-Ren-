import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, byLocale } from "@/lib/admin/data";
import { todayInMadrid } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { PromotionEditor, type PromotionValues } from "./PromotionEditor";

export default async function PromotionsPage() {
  await requireAdmin();
  const supabase = await adminClient();
  const [{ data: promos }, { data: t }] = await Promise.all([
    supabase.from("promotions").select("id, image_path, starts_on, ends_on, is_active, is_featured, sort_order").order("sort_order"),
    supabase.from("promotion_translations").select("promotion_id, locale, title, description"),
  ]);
  const tr = byLocale(t, "promotion_id");
  const today = todayInMadrid();
  const list: PromotionValues[] = (promos ?? []).map((p) => {
    const rows = tr.get(p.id) ?? {};
    return {
      ...p,
      titles: Object.fromEntries(Object.entries(rows).map(([l, r]) => [l, r.title])),
      descriptions: Object.fromEntries(Object.entries(rows).map(([l, r]) => [l, r.description])),
      live: p.is_active && (!p.starts_on || p.starts_on <= today) && (!p.ends_on || p.ends_on >= today),
    };
  });

  return (
    <>
      <PageHeader
        title="Promociones"
        description="Se muestran en la portada mientras estén activas y dentro de sus fechas. La destacada aparece primero."
      />
      <div className="space-y-3">
        {list.map((p) => (
          <PromotionEditor key={p.id} promo={p} />
        ))}
        <PromotionEditor promo={null} />
      </div>
    </>
  );
}
