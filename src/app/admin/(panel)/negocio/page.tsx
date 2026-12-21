import { requireOwner } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { PageHeader } from "@/components/admin/ui";
import { BusinessForm } from "./BusinessForm";

export default async function BusinessPage() {
  await requireOwner();
  const supabase = await adminClient();
  const { data } = await supabase.from("business_settings").select("*").eq("id", 1).single();
  return (
    <>
      <PageHeader
        title="Datos del negocio"
        description="Dirección, contacto, redes y datos legales. Se usan en la web, el pie de página, Google (datos estructurados) y los textos legales. Deja vacío lo que no esté confirmado."
      />
      <BusinessForm values={data ?? {}} />
    </>
  );
}
