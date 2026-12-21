"use client";

import {
  addClosedDate,
  addOpeningHours,
  addShift,
  addSlotBlock,
  deleteClosedDate,
  deleteOpeningHours,
  deleteShift,
  deleteSlotBlock,
  saveBookingSettings,
  toggleShift,
} from "@/actions/admin/availability";
import { ActionForm, ConfirmSubmit, FieldError, SubmitButton } from "@/components/admin/forms";
import { EmptyState } from "@/components/admin/ui";
import type { BookingSettingsRow } from "./page";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
const SHORT = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const hm = (t: string) => t.slice(0, 5);

function WeekdayPicker() {
  return (
    <div className="sm:col-span-full">
      <p className="field-label">Días</p>
      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((d) => (
          <label key={d} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-beige-300 px-3 py-1.5 text-sm has-[:checked]:border-olive-700 has-[:checked]:bg-olive-50">
            <input type="checkbox" name="weekday" value={d} className="accent-olive-700" />
            {SHORT[d]}
          </label>
        ))}
      </div>
      <FieldError name="weekday" />
    </div>
  );
}

function Input({ label, name, wide, ...props }: { label: string; name: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={`f-${name}`} className="field-label">
        {label}
      </label>
      <input id={`f-${name}`} name={name} className="field-input" {...props} />
      <FieldError name={name} />
    </div>
  );
}

function Check({ name, label, defaultChecked, disabled }: { name: string; label: string; defaultChecked?: boolean; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} disabled={disabled} className="h-4 w-4 accent-olive-700" />
      {label}
    </label>
  );
}

// -----------------------------------------------------------------------------
export function OpeningHoursEditor({ rows, canEdit }: { rows: { id: string; weekday: number; opens_at: string; closes_at: string }[]; canEdit: boolean }) {
  return (
    <div className="mt-4 space-y-4">
      {rows.length === 0 ? (
        <EmptyState>Sin horario. En la web aparecerá «Horario pendiente de publicar».</EmptyState>
      ) : (
        <ul className="divide-y divide-beige-300/60 text-sm">
          {rows.map((h) => (
            <li key={h.id} className="flex items-center justify-between py-2">
              <span>
                <span className="inline-block w-12 font-semibold">{SHORT[h.weekday]}</span>
                {hm(h.opens_at)} – {hm(h.closes_at)}
              </span>
              {canEdit && (
                <ActionForm action={deleteOpeningHours}>
                  <input type="hidden" name="id" value={h.id} />
                  <ConfirmSubmit>Quitar</ConfirmSubmit>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <ActionForm action={addOpeningHours} resetOnSuccess className="grid gap-3 rounded-xl bg-cream-50 p-4 sm:grid-cols-3 sm:items-end">
          <WeekdayPicker />
          <Input label="Abre" name="opens_at" type="time" required />
          <Input label="Cierra" name="closes_at" type="time" required />
          <SubmitButton>Añadir horario</SubmitButton>
        </ActionForm>
      )}
      {canEdit && <p className="field-hint">Para horario partido, añade dos tramos el mismo día.</p>}
    </div>
  );
}

// -----------------------------------------------------------------------------
export function BookingSettingsForm({ settings: s, canEdit }: { settings: BookingSettingsRow; canEdit: boolean }) {
  return (
    <ActionForm action={saveBookingSettings} className="mt-4">
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2 sm:col-span-full">
          <Check name="is_enabled" label="Reservas online activadas" defaultChecked={s.is_enabled} />
          <Check name="auto_confirm" label="Confirmar automáticamente (si no, quedan pendientes hasta que las confirmes)" defaultChecked={s.auto_confirm} />
        </div>
        <Input label="Duración de cada reserva (minutos)" name="duration_minutes" type="number" min={15} max={480} defaultValue={s.duration_minutes ?? ""} />
        <Input label="Mínimo de personas" name="min_party_size" type="number" min={1} defaultValue={s.min_party_size} />
        <Input label="Máximo de personas online (vacío = sin límite)" name="max_party_size" type="number" min={1} defaultValue={s.max_party_size ?? ""} />
        <Input label="Antelación mínima (minutos)" name="min_advance_minutes" type="number" min={0} defaultValue={s.min_advance_minutes} />
        <Input label="Antelación máxima (días)" name="max_advance_days" type="number" min={1} max={365} defaultValue={s.max_advance_days} />
        <Input label="Cambios/cancelación online hasta (minutos antes)" name="cancellation_cutoff_minutes" type="number" min={0} defaultValue={s.cancellation_cutoff_minutes} />

        <h3 className="mt-2 font-semibold text-olive-900 sm:col-span-full">Avisos</h3>
        <Input label="Email del local para avisos" name="owner_notification_email" type="email" defaultValue={s.owner_notification_email ?? ""} />
        <Input label="WhatsApp del local para avisos" name="owner_notification_whatsapp" type="tel" defaultValue={s.owner_notification_whatsapp ?? ""} />
        <Input label="Recordatorio (horas antes)" name="reminder_hours_before" type="number" min={1} max={168} defaultValue={s.reminder_hours_before} />
        <div className="space-y-2 sm:col-span-full">
          <Check name="notify_customer_email" label="Email al cliente (creación, confirmación, cambios)" defaultChecked={s.notify_customer_email} />
          <Check name="notify_owner_email" label="Email al local con cada reserva nueva o cancelada" defaultChecked={s.notify_owner_email} />
          <Check name="send_reminders" label="Enviar recordatorios a reservas confirmadas" defaultChecked={s.send_reminders} />
          <Check name="notify_customer_whatsapp" label="WhatsApp al cliente (requiere configurar WhatsApp Business; coste por mensaje)" defaultChecked={s.notify_customer_whatsapp} />
          <Check name="notify_owner_whatsapp" label="WhatsApp al local (requiere configurar WhatsApp Business)" defaultChecked={s.notify_owner_whatsapp} />
        </div>
      </fieldset>
      {canEdit && <SubmitButton className="mt-5">Guardar configuración</SubmitButton>}
    </ActionForm>
  );
}

// -----------------------------------------------------------------------------
type Shift = { id: string; name: string; weekday: number; starts_at: string; last_arrival_at: string; slot_interval_minutes: number; capacity: number; is_active: boolean };

export function ShiftsEditor({ rows, canEdit, weekdayNames }: { rows: Shift[]; canEdit: boolean; weekdayNames: string[] }) {
  return (
    <div className="mt-4 space-y-4">
      {rows.length === 0 ? (
        <EmptyState>No hay turnos. Sin turnos no se pueden hacer reservas online.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Día</th>
                <th>Turno</th>
                <th>Llegadas</th>
                <th>Cada</th>
                <th>Capacidad</th>
                <th>Estado</th>
                {canEdit && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className={s.is_active ? "" : "opacity-50"}>
                  <td>{weekdayNames[s.weekday]}</td>
                  <td>{s.name}</td>
                  <td className="tabular-nums">
                    {hm(s.starts_at)} – {hm(s.last_arrival_at)}
                  </td>
                  <td>{s.slot_interval_minutes} min</td>
                  <td>{s.capacity} pers.</td>
                  <td>{s.is_active ? "Activo" : "Inactivo"}</td>
                  {canEdit && (
                    <td>
                      <div className="flex gap-2">
                        <ActionForm action={toggleShift}>
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="is_active" value={s.is_active ? "" : "on"} />
                          <SubmitButton variant="secondary">{s.is_active ? "Desactivar" : "Activar"}</SubmitButton>
                        </ActionForm>
                        <ActionForm action={deleteShift}>
                          <input type="hidden" name="id" value={s.id} />
                          <ConfirmSubmit>Eliminar</ConfirmSubmit>
                        </ActionForm>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {canEdit && (
        <ActionForm action={addShift} resetOnSuccess className="grid gap-3 rounded-xl bg-cream-50 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <WeekdayPicker />
          <Input label="Nombre" name="name" placeholder="Desayunos" required />
          <Input label="Primera llegada" name="starts_at" type="time" required />
          <Input label="Última llegada" name="last_arrival_at" type="time" required />
          <div>
            <label htmlFor="f-interval" className="field-label">
              Intervalo
            </label>
            <select id="f-interval" name="slot_interval_minutes" defaultValue={30} className="field-input">
              {[15, 20, 30, 45, 60, 90, 120].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </div>
          <Input label="Capacidad (personas)" name="capacity" type="number" min={1} required />
          <div className="sm:col-span-full">
            <SubmitButton>Añadir turno</SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
export function ClosedDates({ rows, today }: { rows: { id: string; date: string; reason: string | null; label: string }[]; today: string }) {
  return (
    <div className="mt-4 space-y-4">
      {rows.length === 0 ? (
        <EmptyState>No hay días cerrados próximos.</EmptyState>
      ) : (
        <ul className="divide-y divide-beige-300/60 text-sm">
          {rows.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="font-semibold first-letter:uppercase">{c.label}</span>
                {c.reason && <span className="text-espresso-500"> · {c.reason}</span>}
              </span>
              <ActionForm action={deleteClosedDate}>
                <input type="hidden" name="id" value={c.id} />
                <ConfirmSubmit>Reabrir</ConfirmSubmit>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={addClosedDate} resetOnSuccess className="grid gap-3 rounded-xl bg-cream-50 p-4 sm:grid-cols-2 sm:items-end">
        <Input label="Fecha" name="date" type="date" min={today} required />
        <Input label="Motivo (interno)" name="reason" maxLength={120} placeholder="Vacaciones, festivo…" />
        <SubmitButton>Cerrar ese día</SubmitButton>
      </ActionForm>
    </div>
  );
}

export function SlotBlocks({
  rows,
  today,
}: {
  rows: { id: string; date: string; starts_at: string; ends_at: string; reason: string | null; label: string }[];
  today: string;
}) {
  return (
    <div className="mt-4 space-y-4">
      {rows.length === 0 ? (
        <EmptyState>No hay franjas bloqueadas próximas.</EmptyState>
      ) : (
        <ul className="divide-y divide-beige-300/60 text-sm">
          {rows.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="font-semibold">{b.label}</span> · {hm(b.starts_at)}–{hm(b.ends_at)}
                {b.reason && <span className="text-espresso-500"> · {b.reason}</span>}
              </span>
              <ActionForm action={deleteSlotBlock}>
                <input type="hidden" name="id" value={b.id} />
                <ConfirmSubmit>Quitar</ConfirmSubmit>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={addSlotBlock} resetOnSuccess className="grid gap-3 rounded-xl bg-cream-50 p-4 sm:grid-cols-2 sm:items-end">
        <Input label="Fecha" name="date" type="date" min={today} required />
        <Input label="Motivo (interno)" name="reason" maxLength={120} placeholder="Evento privado…" />
        <Input label="Desde" name="starts_at" type="time" required />
        <Input label="Hasta" name="ends_at" type="time" required />
        <SubmitButton>Bloquear franja</SubmitButton>
      </ActionForm>
    </div>
  );
}
