import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, byLocale } from "@/lib/admin/data";
import { PageHeader } from "@/components/admin/ui";
import { FaqEditor } from "./FaqEditor";

export default async function FaqAdminPage() {
  await requireAdmin();
  const supabase = await adminClient();
  const [{ data: faqs }, { data: t }] = await Promise.all([
    supabase.from("faqs").select("id, topic, sort_order, is_active").order("topic").order("sort_order"),
    supabase.from("faq_translations").select("faq_id, locale, question, answer"),
  ]);
  const tr = byLocale(t, "faq_id");
  return (
    <>
      <PageHeader
        title="Preguntas frecuentes"
        description="Se muestran en la página de preguntas frecuentes, agrupadas por tema. Escribe solo información confirmada."
      />
      <div className="space-y-3">
        {(faqs ?? []).map((f) => {
          const rows = tr.get(f.id) ?? {};
          return (
            <FaqEditor
              key={f.id}
              faq={{
                ...f,
                questions: Object.fromEntries(Object.entries(rows).map(([l, r]) => [l, r.question])),
                answers: Object.fromEntries(Object.entries(rows).map(([l, r]) => [l, r.answer])),
              }}
            />
          );
        })}
        <FaqEditor faq={null} />
      </div>
    </>
  );
}
