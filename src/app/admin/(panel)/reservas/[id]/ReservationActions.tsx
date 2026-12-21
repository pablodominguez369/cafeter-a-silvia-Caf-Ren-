"use client";

import { setReservationStatus, updateReservation } from "@/actions/admin/reservations";
import { ActionForm, FieldError, SubmitButton } from "@/components/admin/forms";
import type { AdminReservation } from "@/lib/admin/data";
import type { ReservationStatus } from "@/lib/types";

const transitions: Record<ReservationStatus, { to: ReservationStatus; label: string; variant: "primary" | "secondary" | "danger" }[]> = {
  pending: [
    { to: "confirmed", label: "Confirmar", variant: "primary" },
    { to: "rejected", label: "Rechazar", variant: "danger" },
    { to: "cancelled", label: "Cancelar", variant: "secondary" },
  ],
  confirmed: [{ to: "cancelled", label: "Cancelar reserva", variant: "danger" }],
  rejected: [
    { to: "confirmed", label: "Confirmar igualmente", variant: "primary" },
    { to: "pending", label: "Volver a pendiente", variant: "secondary" },
  ],
  cancelled: [
    { to: "confirmed", label: "Reactivar como confirmada", variant: "primary" },
    { to: "pending", label: "Reactivar como pendiente", variant: "secondary" },
  ],
};

export function ReservationActions({ reservation: r }: { reservation: AdminReservation }) {
  const notifiable = (to: ReservationStatus) => to === "confirmed" || to === "rejected" || to === "cancelled";
  return (
    <div className="space-y-6">
      <section className="admin-card">
        <h2 className="admin-h2">Estado</h2>
        {r.notes && (
          <p className="mt-3 rounded-lg bg-cream-100 px-3 py-2 text-sm">
            <span className="font-semibold">Comentario del cliente:</span> {r.notes}
          </p>
        )}
        <ActionForm action={setReservationStatus} className="mt-4">
          <input type="hidden" name="id" value={r.id} />
          <label className="mb-4 flex items-center gap-2 text-sm">
            <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-olive-700" />
            Avisar al cliente por correo (si el envío está configurado)
          </label>
          <div className="flex flex-wrap gap-2">
            {transitions[r.status].map((t) => (
              <SubmitButton key={t.to} name="status" value={t.to} variant={t.variant}>
                {t.label}
                {!notifiable(t.to) && " (sin aviso)"}
              </SubmitButton>
            ))}
          </div>
        </ActionForm>
      </section>

      <section className="admin-card">
        <h2 className="admin-h2">Editar datos</h2>
        <ActionForm action={updateReservation} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={r.id} />
          <Field label="Fecha" name="date"><input type="date" name="date" defaultValue={r.reservation_date} className="field-input" required /></Field>
          <Field label="Hora" name="time"><input type="time" name="time" step={300} defaultValue={r.start_time.slice(0, 5)} className="field-input" required /></Field>
          <Field label="Personas" name="party"><input type="number" name="party" min={1} max={200} defaultValue={r.party_size} className="field-input" required /></Field>
          <Field label="Nombre" name="name"><input name="name" defaultValue={r.customer_name} maxLength={120} className="field-input" required /></Field>
          <Field label="Correo" name="email"><input type="email" name="email" defaultValue={r.customer_email} className="field-input" required /></Field>
          <Field label="Teléfono" name="phone"><input type="tel" name="phone" defaultValue={r.customer_phone} className="field-input" required /></Field>
          <Field label="Comentario del cliente" name="notes" wide><textarea name="notes" rows={2} maxLength={500} defaultValue={r.notes ?? ""} className="field-input" /></Field>
          <Field label="Notas internas (no las ve el cliente)" name="admin_notes" wide><textarea name="admin_notes" rows={2} maxLength={1000} defaultValue={r.admin_notes ?? ""} className="field-input" /></Field>
          <div className="space-y-2 text-sm sm:col-span-2">
            <label className="flex items-center gap-2"><input type="checkbox" name="force" className="h-4 w-4 accent-olive-700" /> Ignorar capacidad (forzar aunque esté completo)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="notify" className="h-4 w-4 accent-olive-700" /> Avisar al cliente del cambio por correo</label>
          </div>
          <div className="sm:col-span-2">
            <SubmitButton>Guardar cambios</SubmitButton>
          </div>
        </ActionForm>
      </section>
    </div>
  );
}

function Field({ label, name, wide, children }: { label: string; name: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label className="field-label">
        {label}
        {children}
      </label>
      <FieldError name={name} />
    </div>
  );
}
