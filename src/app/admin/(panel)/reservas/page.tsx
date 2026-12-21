import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { adminClient, RESERVATION_COLUMNS, type AdminReservation } from "@/lib/admin/data";
import { addDays, formatDate, todayInMadrid } from "@/lib/format";
import { EmptyState, PageHeader, StatusBadge, statusLabel } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import type { ReservationStatus } from "@/lib/types";

const STATUSES = Object.keys(statusLabel) as ReservationStatus[];
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default async function ReservationsAdminPage({ searchParams }: PageProps<"/admin/reservas">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayInMadrid();
  const view = sp.view === "calendar" ? "calendar" : "list";
  const status = STATUSES.includes(sp.status as ReservationStatus) ? (sp.status as ReservationStatus) : null;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";

  // Calendar: one month; list: date range (default next 30 days).
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : today.slice(0, 7);
  const monthStart = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const monthEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const from = view === "calendar" ? monthStart : isDate(sp.from) ? sp.from : today;
  const to = view === "calendar" ? monthEnd : isDate(sp.to) ? sp.to : addDays(today, 30);

  const supabase = await adminClient();
  let query = supabase
    .from("reservations")
    .select(RESERVATION_COLUMNS)
    .gte("reservation_date", from)
    .lte("reservation_date", to)
    .order("reservation_date")
    .order("start_time")
    .limit(500);
  if (status) query = query.eq("status", status);
  if (q) {
    // Escape PostgREST "or" syntax characters in the user's search.
    const safe = q.replace(/[,()*%\\]/g, " ");
    query = query.or(`customer_name.ilike.*${safe}*,customer_email.ilike.*${safe}*,customer_phone.ilike.*${safe}*,code.ilike.*${safe}*`);
  }
  const { data, error } = await query;
  const rows = (data ?? []) as AdminReservation[];

  const qs = (extra: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const base: Record<string, string | null> = { view, status, q: q || null, from: view === "list" ? from : null, to: view === "list" ? to : null, month: view === "calendar" ? month : null };
    for (const [k, v] of Object.entries({ ...base, ...extra })) if (v) p.set(k, v);
    return `/admin/reservas?${p.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Reservas"
        description="Busca, filtra y gestiona las reservas. Los cambios de estado pueden avisar al cliente por correo."
        actions={
          <>
            <Link href="/admin/reservas/nueva" className="admin-btn admin-btn-primary">
              Nueva reserva
            </Link>
            <Link href="/admin/disponibilidad#bloqueos" className="admin-btn admin-btn-secondary">
              Bloquear franjas
            </Link>
          </>
        }
      />

      <form className="admin-card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto_auto] lg:items-end" action="/admin/reservas">
        <input type="hidden" name="view" value={view} />
        <div>
          <label htmlFor="q" className="field-label">Buscar</label>
          <input id="q" name="q" defaultValue={q} placeholder="Nombre, email, teléfono o código" className="field-input" />
        </div>
        <div>
          <label htmlFor="status" className="field-label">Estado</label>
          <select id="status" name="status" defaultValue={status ?? ""} className="field-input">
            <option value="">Todos</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel[s]}</option>
            ))}
          </select>
        </div>
        {view === "list" ? (
          <>
            <div>
              <label htmlFor="from" className="field-label">Desde</label>
              <input id="from" type="date" name="from" defaultValue={from} className="field-input" />
            </div>
            <div>
              <label htmlFor="to" className="field-label">Hasta</label>
              <input id="to" type="date" name="to" defaultValue={to} className="field-input" />
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="month" className="field-label">Mes</label>
            <input id="month" type="month" name="month" defaultValue={month} className="field-input" />
          </div>
        )}
        <button type="submit" className="admin-btn admin-btn-primary">Filtrar</button>
        <div className="flex gap-1 rounded-lg bg-cream-100 p-1">
          <Link href={qs({ view: "list", month: null })} className={cn("rounded-md px-3 py-1.5 text-sm", view === "list" && "bg-white font-semibold shadow-sm")}>Lista</Link>
          <Link href={qs({ view: "calendar", from: null, to: null, month })} className={cn("rounded-md px-3 py-1.5 text-sm", view === "calendar" && "bg-white font-semibold shadow-sm")}>Calendario</Link>
        </div>
      </form>

      {error && <p className="mb-4 text-sm text-danger-600">No se han podido cargar las reservas.</p>}

      {view === "calendar" ? (
        <MonthCalendar month={month} rows={rows} today={today} qs={qs} />
      ) : rows.length === 0 ? (
        <EmptyState>No hay reservas con estos filtros.</EmptyState>
      ) : (
        <div className="admin-card overflow-x-auto p-0 sm:p-0">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Cliente</th>
                <th>Pax</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th>Código</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-cream-50">
                  <td className="whitespace-nowrap">{formatDate(r.reservation_date, "es", { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td className="tabular-nums">{r.start_time.slice(0, 5)}</td>
                  <td>
                    <Link href={`/admin/reservas/${r.id}`} className="font-semibold text-olive-900 underline-offset-2 hover:underline">
                      {r.customer_name}
                    </Link>
                    {r.notes && <p className="mt-0.5 max-w-xs truncate text-xs text-espresso-500" title={r.notes}>📝 {r.notes}</p>}
                  </td>
                  <td className="tabular-nums">{r.party_size}</td>
                  <td className="text-xs">
                    <a href={`tel:${r.customer_phone}`} className="block hover:underline">{r.customer_phone}</a>
                    <a href={`mailto:${r.customer_email}`} className="block text-espresso-500 hover:underline">{r.customer_email}</a>
                  </td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="font-mono text-xs">{r.code}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 500 && <p className="p-3 text-xs text-espresso-500">Se muestran las primeras 500. Acota las fechas.</p>}
        </div>
      )}
    </>
  );
}

function MonthCalendar({ month, rows, today, qs }: { month: string; rows: AdminReservation[]; today: string; qs: (e: Record<string, string | null>) => string }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const byDay = new Map<string, AdminReservation[]>();
  for (const r of rows) byDay.set(r.reservation_date, [...(byDay.get(r.reservation_date) ?? []), r]);
  const label = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);

  return (
    <div className="admin-card">
      <div className="mb-4 flex items-center justify-between">
        <Link href={qs({ month: prev })} className="admin-btn admin-btn-secondary">← Anterior</Link>
        <p className="admin-h2 first-letter:uppercase">{label}</p>
        <Link href={qs({ month: next })} className="admin-btn admin-btn-secondary">Siguiente →</Link>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase text-espresso-500">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: offset }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const list = byDay.get(date) ?? [];
          const active = list.filter((r) => r.status === "pending" || r.status === "confirmed");
          const pending = list.filter((r) => r.status === "pending").length;
          return (
            <Link
              key={date}
              href={`/admin/reservas?view=list&from=${date}&to=${date}`}
              className={cn(
                "min-h-20 rounded-lg border p-1.5 text-left text-xs transition-colors hover:border-olive-600",
                date === today ? "border-gold-500 bg-gold-300/10" : "border-beige-300/70 bg-white",
              )}
            >
              <span className="font-semibold">{i + 1}</span>
              {active.length > 0 && (
                <span className="mt-1 block text-olive-900">
                  {active.length} res. · {active.reduce((n, r) => n + r.party_size, 0)} pax
                </span>
              )}
              {pending > 0 && <span className="mt-0.5 block font-semibold text-warning-600">{pending} pend.</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
