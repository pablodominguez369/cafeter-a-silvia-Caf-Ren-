import { requireAdmin } from "@/lib/admin/auth";
import { adminClient } from "@/lib/admin/data";
import { formatDate, todayInMadrid } from "@/lib/format";
import { Notice, PageHeader, weekdayNames } from "@/components/admin/ui";
import { BookingSettingsForm, ClosedDates, OpeningHoursEditor, ShiftsEditor, SlotBlocks } from "./editors";

export type BookingSettingsRow = {
  is_enabled: boolean;
  auto_confirm: boolean;
  duration_minutes: number | null;
  min_party_size: number;
  max_party_size: number | null;
  min_advance_minutes: number;
  max_advance_days: number;
  cancellation_cutoff_minutes: number;
  reminder_hours_before: number;
  send_reminders: boolean;
  owner_notification_email: string | null;
  owner_notification_whatsapp: string | null;
  notify_owner_email: boolean;
  notify_owner_whatsapp: boolean;
  notify_customer_email: boolean;
  notify_customer_whatsapp: boolean;
};

export default async function AvailabilityPage() {
  const session = await requireAdmin();
  const isOwner = session.role === "owner";
  const supabase = await adminClient();
  const today = todayInMadrid();
  const [settings, shifts, hours, closed, blocks] = await Promise.all([
    supabase.from("booking_settings").select("*").eq("id", 1).single(),
    supabase.from("service_shifts").select("id, name, weekday, starts_at, last_arrival_at, slot_interval_minutes, capacity, is_active").order("weekday").order("starts_at"),
    supabase.from("opening_hours").select("id, weekday, opens_at, closes_at").order("weekday").order("opens_at"),
    supabase.from("closed_dates").select("id, date, reason").gte("date", today).order("date"),
    supabase.from("slot_blocks").select("id, date, starts_at, ends_at, reason").gte("date", today).order("date").order("starts_at"),
  ]);

  return (
    <>
      <PageHeader
        title="Disponibilidad"
        description="Horario público, turnos y capacidad para reservas, días cerrados y franjas bloqueadas."
      />
      {!isOwner && (
        <Notice className="mb-6">
          Solo el propietario puede cambiar la configuración, los turnos y el horario. Tú puedes cerrar días y bloquear franjas.
        </Notice>
      )}

      <div className="space-y-6">
        <section className="admin-card">
          <h2 className="admin-h2">Horario de apertura (se muestra en la web)</h2>
          <OpeningHoursEditor rows={hours.data ?? []} canEdit={isOwner} />
        </section>

        <section className="admin-card">
          <h2 className="admin-h2">Configuración de reservas</h2>
          {settings.data && <BookingSettingsForm settings={settings.data as BookingSettingsRow} canEdit={isOwner} />}
        </section>

        <section className="admin-card">
          <h2 className="admin-h2">Turnos y capacidad</h2>
          <p className="mt-1 text-sm text-espresso-500">
            Cada turno define a qué horas se puede llegar y cuántas personas pueden estar a la vez. La capacidad debe ser la real del
            local: no la inventamos.
          </p>
          <ShiftsEditor rows={shifts.data ?? []} canEdit={isOwner} weekdayNames={weekdayNames} />
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="admin-card">
            <h2 className="admin-h2">Días cerrados</h2>
            <ClosedDates rows={(closed.data ?? []).map((c) => ({ ...c, label: formatDate(c.date, "es", { dateStyle: "full" }) }))} today={today} />
          </section>
          <section id="bloqueos" className="admin-card">
            <h2 className="admin-h2">Franjas bloqueadas</h2>
            <SlotBlocks rows={(blocks.data ?? []).map((b) => ({ ...b, label: formatDate(b.date, "es", { dateStyle: "medium" }) }))} today={today} />
          </section>
        </div>
      </div>
    </>
  );
}
