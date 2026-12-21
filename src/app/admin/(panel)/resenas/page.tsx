import { requireAdmin } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { Notice, PageHeader } from "@/components/admin/ui";
import { ReviewEditor } from "./ReviewEditor";

export default async function ReviewsAdminPage() {
  await requireAdmin();
  const supabase = await adminClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, author_name, rating, body, locale, source, source_url, review_date, is_published")
    .order("review_date", { ascending: false, nullsFirst: false });
  return (
    <>
      <PageHeader title="Reseñas" description="Reseñas reales de clientes, copiadas de Google, Tripadvisor u otra fuente pública, siempre con enlace al original." />
      <Notice tone="warning" className="mb-6">
        No publiques reseñas inventadas, modificadas o compradas: es una práctica comercial desleal y puede ser sancionada. La web no
        muestra puntuaciones agregadas ni datos estructurados de valoración.
      </Notice>
      <div className="space-y-3">
        {(data ?? []).map((r) => (
          <ReviewEditor key={r.id} review={r} />
        ))}
        <ReviewEditor review={null} />
      </div>
    </>
  );
}
