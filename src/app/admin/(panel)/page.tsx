import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, RESERVATION_COLUMNS, type AdminReservation } from "@/lib/admin/data";
import { serverEnv } from "@/lib/env.server";
import { addDays, formatDate, todayInMadrid } from "@/lib/format";
import { EmptyState, Notice, PageHeader, StatusBadge } from "@/components/admin/ui";

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const session = await requireAdmin();
  const sp = await searchParams;
  const supabase = await adminClient();
  const today = todayInMadrid();
  const in7 = addDays(today, 7);

  const [todayRes, pendingRes, upcomingRes, products, promos, booking, business, hours, shifts] = await Promise.all([
    supabase.from("reservations").select(RESERVATION_COLUMNS).eq("reservation_date", today).in("status", ["pending", "confirmed"]).order("start_time"),
    supabase.from("reservations").select(RESERVATION_COLUMNS).eq("status", "pending").gte("reservation_date", today).order("reservation_date").order("start_time").limit(20),
    supabase.from("reservations").select("party_size, status").gt("reservation_date", today).lte("reservation_date", in7).in("status", ["pending", "confirmed"]),
    supabase.from("products").select("id, is_published, is_available, is_demo, price_cents"),
    supabase.from("promotions").select("id, is_active, ends_on"),
    supabase.from("booking_settings").select("is_enabled, duration_minutes, owner_notification_email").eq("id", 1).maybeSingle(),
    supabase.from("business_settings").select("address_line, phone, legal_name, tax_id, email").eq("id", 1).maybeSingle(),
    supabase.from("opening_hours").select("id"),
    supabase.from("service_shifts").select("id").eq("is_active", true),
  ]);

  const todays = (todayRes.data ?? []) as AdminReservation[];
  const pending = (pendingRes.data ?? []) as AdminReservation[];
  const upcoming = upcomingRes.data ?? [];
  const productRows = products.data ?? [];
  const activePromos = (promos.data ?? []).filter((p) => p.is_active && (!p.ends_on || p.ends_on >= today)).length;

  const warnings: { text: string; href: string }[] = [];
  if (!business.data?.address_line || !business.data?.phone) warnings.push({ text: "Faltan la dirección o el teléfono del local.", href: "/admin/negocio" });
  if (!business.data?.legal_name || !business.data?.tax_id) warnings.push({ text: "Faltan los datos legales (titular y NIF) para el aviso legal y la privacidad.", href: "/admin/negocio" });
  if ((hours.data ?? []).length === 0) warnings.push({ text: "No hay horario de apertura configurado.", href: "/admin/disponibilidad" });
  if (!booking.data?.is_enabled) warnings.push({ text: "Las reservas online están desactivadas.", href: "/admin/disponibilidad" });
  else if (!booking.data.duration_minutes || (shifts.data ?? []).length === 0)
    warnings.push({ text: "Las reservas están activadas pero falta la duración o algún turno activo.", href: "/admin/disponibilidad" });
  if (!serverEnv.resendApiKey || !serverEnv.emailFrom) warnings.push({ text: "El envío de correos no está configurado (RESEND_API_KEY / EMAIL_FROM). No se envían emails.", href: "/admin/reservas" });
  if (productRows.length === 0) warnings.push({ text: "La carta está vacía.", href: "/admin/carta" });
  if (productRows.some((p) => p.is_demo)) warnings.push({ text: "Hay productos de demostración en la carta. Sustitúyelos o elimínalos antes de publicar.", href: "/admin/carta" });

  const stats = [
    { label: "Reservas hoy", value: todays.length, sub: `${todays.reduce((n, r) => n + r.party_size, 0)} personas` },
    { label: "Pendientes de confirmar", value: pending.length, sub: "desde hoy" },
    { label: "Próximos 7 días", value: upcoming.length, sub: `${upcoming.reduce((n, r) => n + r.party_size, 0)} personas` },
    { label: "Productos publicados", value: productRows.filter((p) => p.is_published).length, sub: `${productRows.filter((p) => p.price_cents === null).length} sin precio` },
    { label: "Promociones activas", value: activePromos, sub: "" },
  ];

  return (
    <>
      <PageHeader title={`Hola${session.displayName ? `, ${session.displayName}` : ""}`} description={formatDate(today, "es", { dateStyle: "full" })} />
      {sp.denied && <Notice tone="warning" className="mb-6">Esa sección solo está disponible para el propietario.</Notice>}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="admin-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-espresso-500">{s.label}</p>
            <p className="mt-2 font-serif text-4xl text-olive-950">{s.value}</p>
            {s.sub && <p className="mt-1 text-xs text-espresso-500">{s.sub}</p>}
          </div>
        ))}
      </section>

      {warnings.length > 0 && (
        <section className="admin-card mt-6">
          <h2 className="admin-h2">Pendiente de configurar</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {warnings.map((w) => (
              <li key={w.text} className="flex items-start gap-2">
                <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-warning-600" />
                <Link href={w.href} className="hover:underline">
                  {w.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="admin-card">
          <div className="flex items-center justify-between">
            <h2 className="admin-h2">Hoy</h2>
            <Link href={`/admin/reservas?from=${today}&to=${today}`} className="text-sm font-semibold text-olive-800 underline">
              Ver todas
            </Link>
          </div>
          <ReservationMiniList rows={todays} empty="No hay reservas para hoy." />
        </section>
        <section className="admin-card">
          <div className="flex items-center justify-between">
            <h2 className="admin-h2">Pendientes</h2>
            <Link href="/admin/reservas?status=pending" className="text-sm font-semibold text-olive-800 underline">
              Ver todas
            </Link>
          </div>
          <ReservationMiniList rows={pending} empty="No hay reservas pendientes." showDate />
        </section>
      </div>
    </>
  );
}

function ReservationMiniList({ rows, empty, showDate }: { rows: AdminReservation[]; empty: string; showDate?: boolean }) {
  if (rows.length === 0) return <div className="mt-4"><EmptyState>{empty}</EmptyState></div>;
  return (
    <ul className="mt-4 divide-y divide-beige-300/60">
      {rows.map((r) => (
        <li key={r.id}>
          <Link href={`/admin/reservas/${r.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-cream-50">
            <span className="min-w-0">
              <span className="font-semibold tabular-nums">
                {showDate && `${formatDate(r.reservation_date, "es", { day: "numeric", month: "short" })} · `}
                {r.start_time.slice(0, 5)}
              </span>
              <span className="ml-2 truncate">{r.customer_name}</span>
              <span className="ml-2 text-espresso-500">· {r.party_size} pax</span>
            </span>
            <StatusBadge status={r.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
