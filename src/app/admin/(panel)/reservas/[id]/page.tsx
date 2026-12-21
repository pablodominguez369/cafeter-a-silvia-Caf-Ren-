import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, RESERVATION_COLUMNS, type AdminReservation } from "@/lib/admin/data";
import { formatDate } from "@/lib/format";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { ReservationActions } from "./ReservationActions";

const dt = new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" });

const eventLabel: Record<string, string> = {
  created: "Creada",
  modified: "Modificada",
  confirmed: "Confirmada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};

export default async function ReservationDetailPage({ params }: PageProps<"/admin/reservas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await adminClient();
  const [{ data }, { data: events }, { data: notifications }] = await Promise.all([
    supabase.from("reservations").select(RESERVATION_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("reservation_events").select("id, event, actor, details, created_at").eq("reservation_id", id).order("created_at"),
    supabase.from("notification_log").select("id, channel, recipient_type, kind, status, error, created_at").eq("reservation_id", id).order("created_at"),
  ]);
  if (!data) notFound();
  const r = data as AdminReservation;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/reservas" className="text-olive-800 underline">← Reservas</Link>
      </p>
      <PageHeader
        title={`${r.customer_name} · ${r.party_size} pax`}
        description={`${formatDate(r.reservation_date, "es", { dateStyle: "full" })} a las ${r.start_time.slice(0, 5)} (hasta ${r.end_time.slice(0, 5)}) · ${r.code}`}
        actions={<StatusBadge status={r.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ReservationActions reservation={r} />

        <aside className="space-y-6">
          <section className="admin-card text-sm">
            <h2 className="admin-h2 text-xl">Contacto</h2>
            <dl className="mt-3 space-y-2">
              <div><dt className="text-espresso-500">Teléfono</dt><dd><a className="font-semibold underline" href={`tel:${r.customer_phone}`}>{r.customer_phone}</a></dd></div>
              <div><dt className="text-espresso-500">Correo</dt><dd><a className="break-all font-semibold underline" href={`mailto:${r.customer_email}`}>{r.customer_email}</a></dd></div>
              <div><dt className="text-espresso-500">Idioma</dt><dd>{r.locale.toUpperCase()}</dd></div>
              <div><dt className="text-espresso-500">Origen</dt><dd>{r.source === "web" ? "Web" : "Panel"} · {dt.format(new Date(r.created_at))}</dd></div>
              {r.reminder_sent_at && <div><dt className="text-espresso-500">Recordatorio</dt><dd>{dt.format(new Date(r.reminder_sent_at))}</dd></div>}
            </dl>
          </section>

          <section className="admin-card text-sm">
            <h2 className="admin-h2 text-xl">Historial</h2>
            <ol className="mt-3 space-y-2">
              {(events ?? []).map((e) => (
                <li key={e.id}>
                  <span className="font-semibold">{eventLabel[e.event] ?? e.event}</span>
                  <span className="text-espresso-500"> · {e.actor === "customer" ? "cliente" : e.actor === "admin" ? "panel" : e.actor}</span>
                  <span className="block text-xs text-espresso-500">{dt.format(new Date(e.created_at))}</span>
                  {e.details && Object.keys(e.details).length > 0 && (
                    <code className="mt-0.5 block break-all text-[0.6875rem] text-espresso-500">{JSON.stringify(e.details)}</code>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section className="admin-card text-sm">
            <h2 className="admin-h2 text-xl">Notificaciones</h2>
            {(notifications ?? []).length === 0 ? (
              <p className="mt-3 text-espresso-500">Ninguna registrada.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {(notifications ?? []).map((n) => (
                  <li key={n.id}>
                    <span className="font-semibold">{n.channel === "email" ? "Email" : "WhatsApp"} → {n.recipient_type === "customer" ? "cliente" : "local"}</span>
                    <span className="text-espresso-500"> · {n.kind}</span>
                    <span
                      className={
                        n.status === "sent" ? "block text-success-600" : n.status === "failed" ? "block text-danger-600" : "block text-espresso-500"
                      }
                    >
                      {n.status === "sent" ? "Enviado" : n.status === "failed" ? "Fallido" : "No enviado"}
                      {n.error ? ` (${n.error})` : ""} · {dt.format(new Date(n.created_at))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
