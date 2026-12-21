import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { todayInMadrid } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { NewReservationForm } from "./NewReservationForm";

export default async function NewReservationPage() {
  await requireAdmin();
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/reservas" className="text-olive-800 underline">← Reservas</Link>
      </p>
      <PageHeader
        title="Nueva reserva"
        description="Para reservas por teléfono o en persona. Se crean confirmadas y se comprueba la capacidad (puedes forzarla)."
      />
      <NewReservationForm idempotencyKey={randomUUID()} today={todayInMadrid()} />
    </>
  );
}
